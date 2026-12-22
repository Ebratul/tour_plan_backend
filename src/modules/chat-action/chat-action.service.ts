import type { ChatAction, Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { dhakaToday, nightsBetween, toDateOnly } from '../../utils/date';
import type { AuthUser } from '../../types/express';
import type { LocalizedText } from '../../types/common';
import { BusTicketService } from '../bus-ticket/bus-ticket.service';
import { BusTripService } from '../bus-trip/bus-trip.service';
import { HotelBookingService } from '../hotel-booking/hotel-booking.service';
import { RoomService } from '../room/room.service';
import { TourPlanService } from '../tour-plan/tour-plan.service';
import { CHAT_ACTION_TTL_MS } from './chat-action.constant';
import type { ActionCard, ActionSummary, ProposeInput } from './chat-action.interface';

const resultHref = (kind: ChatAction['kind'], resultId: string) =>
  kind === 'BUS_TICKET' ? '/account' : kind === 'HOTEL_BOOKING' ? '/account?tab=hotel' : `/trips/${resultId}`;

const toCard = (a: ChatAction): ActionCard => ({
  type: 'action',
  id: a.id,
  kind: a.kind,
  status: a.status,
  summary: a.summary as unknown as ActionSummary,
  total: a.total,
  expiresAt: a.expiresAt.toISOString(),
  ...(a.status === 'CONFIRMED' && a.resultId ? { href: resultHref(a.kind, a.resultId) } : {}),
});

/** Marks a pending action expired once its time is up, so it can no longer be confirmed. */
const settle = async (a: ChatAction) => {
  if (a.status === 'PENDING' && a.expiresAt <= new Date()) {
    return prisma.chatAction.update({ where: { id: a.id }, data: { status: 'EXPIRED' } });
  }
  return a;
};

const findOwn = async (id: string, user: AuthUser) => {
  const action = await prisma.chatAction.findFirst({ where: { id, deletedAt: null, ...(user.role === 'ADMIN' ? {} : { userId: user.id }) } });
  if (!action) throw new AppError(404, 'Request not found', 'NOT_FOUND');
  return settle(action);
};

/** Checks the request now so the user only ever sees options that can actually be booked. */
async function preview(input: ProposeInput, user: { name: string; phone: string | null }): Promise<{ payload: Prisma.InputJsonValue; summary: ActionSummary; total: number }> {
  switch (input.kind) {
    case 'BUS_TICKET': {
      const trip = await prisma.busTrip.findFirst({ where: { id: input.tripId, deletedAt: null }, include: { bus: { include: { operator: true } }, fromDistrict: true, toDistrict: true } });
      if (!trip) throw new AppError(404, 'Trip not found', 'NOT_FOUND');
      const { layout } = await BusTripService.seats(trip.id);
      if (trip.status !== 'SCHEDULED' || trip.departureAt <= new Date()) throw new AppError(422, 'This bus has already left or is not running', 'TRIP_CLOSED');
      const seats = [...new Set(input.seats)];
      const all = new Map(layout.flat().map((s) => [s.seatNo, s.booked]));
      const unknown = seats.filter((s) => !all.has(s));
      if (unknown.length) throw new AppError(400, `These seats do not exist on this bus: ${unknown.join(', ')}`, 'INVALID_SEAT');
      const taken = seats.filter((s) => all.get(s));
      if (taken.length) throw new AppError(409, `Already booked: ${taken.join(', ')}. Pick other seats`, 'SEAT_TAKEN');
      const phone = input.phone ?? user.phone;
      if (!phone) throw new AppError(422, 'A phone number is needed for the ticket. Ask the traveller for it', 'PHONE_REQUIRED');
      const passengerName = input.passengerName ?? user.name;
      return {
        payload: { tripId: trip.id, seats, passengerName, phone },
        total: trip.fare * seats.length,
        summary: {
          kind: 'BUS_TICKET',
          title: { en: `${(trip.fromDistrict.name as unknown as LocalizedText).en} → ${(trip.toDistrict.name as unknown as LocalizedText).en}`, bn: `${(trip.fromDistrict.name as unknown as LocalizedText).bn} → ${(trip.toDistrict.name as unknown as LocalizedText).bn}` },
          operator: trip.bus.operator.name,
          busType: trip.bus.type,
          departureAt: trip.departureAt.toISOString(),
          seats,
          passengerName,
        },
      };
    }
    case 'HOTEL_BOOKING': {
      const checkIn = toDateOnly(input.checkIn);
      const checkOut = toDateOnly(input.checkOut);
      const nights = nightsBetween(checkIn, checkOut);
      if (checkIn < dhakaToday() || nights < 1) throw new AppError(400, 'Check the dates: check-in must be today or later and before check-out', 'INVALID_DATES');
      const room = await prisma.room.findFirst({ where: { id: input.roomId, deletedAt: null }, include: { hotel: true } });
      if (!room || room.hotel.deletedAt || room.hotel.status !== 'APPROVED') throw new AppError(404, 'Room not found', 'NOT_FOUND');
      if (input.guests > room.capacity * input.units) throw new AppError(422, `This room fits ${room.capacity} guests per unit. Add units or pick another room`, 'CAPACITY_EXCEEDED');
      const free = await RoomService.availability(room.id, input.checkIn, input.checkOut);
      if (free.available < input.units) throw new AppError(409, 'This room is not free for these dates', 'ROOM_UNAVAILABLE');
      return {
        payload: { roomId: room.id, checkIn: input.checkIn, checkOut: input.checkOut, units: input.units, guests: input.guests },
        total: room.pricePerNight * nights * input.units,
        summary: { kind: 'HOTEL_BOOKING', title: room.hotel.name as unknown as LocalizedText, room: room.title as unknown as LocalizedText, checkIn: input.checkIn, checkOut: input.checkOut, nights, units: input.units, guests: input.guests },
      };
    }
    case 'TOUR_PLAN': {
      const plan = { origin: input.origin, destination: input.destination, startDate: input.startDate, endDate: input.endDate, travellers: input.travellers, budget: input.budget, preferences: [] };
      const s = await TourPlanService.suggest(plan);
      return {
        payload: plan,
        total: s.breakdown.total,
        summary: { kind: 'TOUR_PLAN', title: s.destination.name as LocalizedText, origin: s.origin.name as LocalizedText, startDate: s.startDate, endDate: s.endDate, travellers: input.travellers, budget: input.budget },
      };
    }
  }
}

export const ChatActionService = {
  /** The assistant proposes; nothing is booked here. */
  async propose(input: ProposeInput): Promise<ActionCard> {
    const user = await prisma.user.findFirst({ where: { id: input.userId, deletedAt: null }, select: { id: true, name: true, phone: true, status: true } });
    if (!user) throw new AppError(401, 'The traveller must log in before booking', 'LOGIN_REQUIRED');
    if (user.status === 'BLOCKED') throw new AppError(403, 'This account is blocked', 'FORBIDDEN');
    const { payload, summary, total } = await preview(input, user);
    const action = await prisma.chatAction.create({
      data: { userId: user.id, kind: input.kind, payload, summary: summary as unknown as Prisma.InputJsonValue, total, expiresAt: new Date(Date.now() + CHAT_ACTION_TTL_MS) },
    });
    return toCard(action);
  },

  async getOne(id: string, user: AuthUser) {
    return toCard(await findOwn(id, user));
  },

  /** The user pressed Confirm: run the same service the booking pages use, as that user. */
  async confirm(id: string, user: AuthUser) {
    const action = await findOwn(id, user);
    if (action.userId !== user.id) throw new AppError(403, 'Only the traveller can confirm this', 'FORBIDDEN');
    if (action.status === 'EXPIRED') throw new AppError(409, 'This request expired. Ask the assistant again', 'ACTION_EXPIRED');
    if (action.status !== 'PENDING') throw new AppError(409, 'This request is already closed', 'ACTION_CLOSED');
    // claim it first so a double click cannot book twice
    const claimed = await prisma.chatAction.updateMany({ where: { id, status: 'PENDING' }, data: { status: 'CONFIRMED' } });
    if (claimed.count !== 1) throw new AppError(409, 'This request is already closed', 'ACTION_CLOSED');

    const p = action.payload as Record<string, unknown>;
    try {
      let resultId: string;
      if (action.kind === 'BUS_TICKET') {
        const ticket = await BusTicketService.create({ tripId: String(p.tripId), seats: p.seats as string[], passengerName: String(p.passengerName), phone: String(p.phone), direction: 'OUTBOUND' }, user);
        resultId = ticket.id;
      } else if (action.kind === 'HOTEL_BOOKING') {
        const booking = await HotelBookingService.create({ roomId: String(p.roomId), checkIn: String(p.checkIn), checkOut: String(p.checkOut), units: Number(p.units), guests: Number(p.guests) }, user);
        resultId = booking.id;
      } else {
        const plan = await TourPlanService.create({ ...(p as unknown as Parameters<typeof TourPlanService.create>[0]) }, user);
        resultId = plan.id;
      }
      const done = await prisma.chatAction.update({ where: { id }, data: { resultId } });
      return toCard(done);
    } catch (err) {
      await prisma.chatAction.update({ where: { id }, data: { status: 'FAILED', error: err instanceof Error ? err.message.slice(0, 300) : 'Failed' } });
      throw err;
    }
  },

  async cancel(id: string, user: AuthUser) {
    const action = await findOwn(id, user);
    if (action.status !== 'PENDING') throw new AppError(409, 'This request is already closed', 'ACTION_CLOSED');
    return toCard(await prisma.chatAction.update({ where: { id }, data: { status: 'CANCELLED' } }));
  },

  // ---------- admin
  async list(q: { page?: number; limit?: number; status?: string; kind?: string; userId?: string }) {
    const page = Math.max(1, Number(q.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(q.limit) || 20));
    const where: Prisma.ChatActionWhereInput = {
      deletedAt: null,
      ...(q.status ? { status: q.status as ChatAction['status'] } : {}),
      ...(q.kind ? { kind: q.kind as ChatAction['kind'] } : {}),
      ...(q.userId ? { userId: q.userId } : {}),
    };
    const [data, total] = await Promise.all([
      prisma.chatAction.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: limit, include: { user: { select: { id: true, name: true, email: true } } } }),
      prisma.chatAction.count({ where }),
    ]);
    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  },

  async adminCancel(id: string, admin: AuthUser) {
    const action = await findOwn(id, admin);
    if (action.status !== 'PENDING') throw new AppError(409, 'Only pending requests can be cancelled', 'ACTION_CLOSED');
    const updated = await prisma.chatAction.update({ where: { id }, data: { status: 'CANCELLED' } });
    await prisma.auditLog.create({ data: { adminId: admin.id, action: 'STATUS', entity: 'ChatAction', entityId: id, before: { status: action.status }, after: { status: 'CANCELLED' } } }).catch(() => undefined);
    return toCard(updated);
  },

  async remove(id: string, admin: AuthUser) {
    const action = await findOwn(id, admin);
    await prisma.chatAction.update({ where: { id }, data: { deletedAt: new Date() } });
    await prisma.auditLog.create({ data: { adminId: admin.id, action: 'DELETE', entity: 'ChatAction', entityId: id, before: { status: action.status, kind: action.kind } } }).catch(() => undefined);
    return { id };
  },
};
