import crypto from 'node:crypto';
import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { buildCrud, isAdmin, type ListQuery } from '../../utils/crud';
import type { AuthUser } from '../../types/express';
import { SettingService } from '../setting/setting.service';
import { seatLabels } from '../bus/bus.constant';
import type { CreateTicketInput } from './bus-ticket.interface';
import { NotificationService } from '../notification/notification.service';
import { PaymentService } from '../payment/payment.service';
import { TourPlanService } from '../tour-plan/tour-plan.service';

const include = {
  trip: {
    select: {
      id: true, departureAt: true, arrivalAt: true, boardingPoint: true, droppingPoint: true, status: true,
      fromDistrict: { select: { name: true, slug: true } },
      toDistrict: { select: { name: true, slug: true } },
      bus: { select: { busNumber: true, type: true, operator: { select: { name: true, phone: true } } } },
    },
  },
} satisfies Prisma.BusTicketInclude;

const crud = buildCrud({ model: 'busTicket', label: 'Bus ticket', plainSearch: ['pnr', 'passengerName', 'phone'], filters: ['status', 'tripId', 'direction'], sortable: ['createdAt'], include, privateRead: true });

const newPnr = () => `TP${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

export const BusTicketService = {
  ...crud,

  async create(input: CreateTicketInput, user: AuthUser) {
    const seats = [...new Set(input.seats)];
    const maxSeats = SettingService.getCached<number>('max_seats_per_ticket', 6);
    if (seats.length > maxSeats) throw new AppError(400, `You can book at most ${maxSeats} seats at a time`, 'TOO_MANY_SEATS');

    if (input.tourPlanId) await TourPlanService.assertOpenPlan(input.tourPlanId, user);
    const trip = await prisma.busTrip.findFirst({ where: { id: input.tripId, deletedAt: null }, include: { bus: { include: { operator: true } } } });
    if (!trip) throw new AppError(404, 'Trip not found', 'NOT_FOUND');
    if (trip.status !== 'SCHEDULED' || trip.departureAt <= new Date() || trip.bus.operator.status !== 'APPROVED') {
      throw new AppError(422, 'This trip can no longer be booked', 'TRIP_NOT_BOOKABLE');
    }
    const valid = new Set(seatLabels(trip.bus.rows, trip.bus.seatsPerRow).flat());
    const invalid = seats.filter((s) => !valid.has(s));
    if (invalid.length) throw new AppError(400, `Seat ${invalid.join(', ')} does not exist on this bus`, 'INVALID_SEAT');

    if (input.direction === 'RETURN' && input.outboundTicketId) {
      const outbound = await prisma.busTicket.findFirst({ where: { id: input.outboundTicketId, userId: user.id, deletedAt: null }, include: { trip: true } });
      if (!outbound) throw new AppError(404, 'Outbound ticket not found', 'NOT_FOUND');
      if (trip.departureAt <= outbound.trip.arrivalAt) throw new AppError(400, 'The return bus must leave after your outbound bus arrives', 'INVALID_RETURN_DATE');
    }

    let created;
    try {
      created = await prisma.$transaction(async (tx) => {
        const ticket = await tx.busTicket.create({
          data: {
            pnr: newPnr(), userId: user.id, tripId: trip.id, ownerId: trip.ownerId, passengerName: input.passengerName, phone: input.phone,
            seats, fare: trip.fare, total: trip.fare * seats.length, direction: input.direction, tourPlanId: input.tourPlanId,
          },
        });
        // unique (tripId, seatNo) makes a parallel booking of the same seat fail here
        await tx.busTicketSeat.createMany({ data: seats.map((seatNo) => ({ tripId: trip.id, ticketId: ticket.id, seatNo })) });
        return tx.busTicket.findUniqueOrThrow({ where: { id: ticket.id }, include });
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new AppError(409, 'One of these seats was just booked by someone else. Pick another seat', 'SEAT_TAKEN');
      }
      throw err;
    }
    if (input.tourPlanId) await TourPlanService.markBooked(input.tourPlanId);
    NotificationService.notify(user.id, {
      type: 'BOOKING',
      title: { en: `Ticket ${created.pnr} confirmed`, bn: `টিকিট ${created.pnr} নিশ্চিত` },
      body: { en: `${trip.bus.operator.name} · seat ${seats.join(', ')}`, bn: `${trip.bus.operator.name} · সিট ${seats.join(', ')}` },
      href: '/account?tab=tickets',
    });
    return created;
  },

  /** Admin delete also frees the seats. */
  async remove(id: string, user?: AuthUser) {
    await prisma.busTicketSeat.deleteMany({ where: { ticketId: id } });
    return crud.remove(id, user);
  },

  listMy: (q: ListQuery, user: AuthUser) => crud.list(q, user, { userId: user.id }, true),

  async byPnr(pnr: string) {
    const ticket = await prisma.busTicket.findFirst({ where: { pnr: pnr.toUpperCase(), deletedAt: null }, include });
    if (!ticket) throw new AppError(404, 'No ticket found for this PNR', 'NOT_FOUND');
    return { ...ticket, phone: `${ticket.phone.slice(0, 3)}*****${ticket.phone.slice(-3)}` };
  },

  async cancel(id: string, user: AuthUser) {
    const ticket = await prisma.busTicket.findFirst({ where: { id, deletedAt: null }, include: { trip: true } });
    if (!ticket) throw new AppError(404, 'Ticket not found', 'NOT_FOUND');
    if (ticket.userId !== user.id && ticket.ownerId !== user.id && !isAdmin(user)) throw new AppError(403, 'This ticket is not yours', 'NOT_OWNER');
    if (ticket.status === 'CANCELLED') throw new AppError(422, 'Ticket is already cancelled', 'CANNOT_CANCEL');
    if (ticket.trip.departureAt <= new Date() && !isAdmin(user)) throw new AppError(422, 'The bus has already left', 'CANNOT_CANCEL');
    return prisma.$transaction(async (tx) => {
      await tx.busTicketSeat.deleteMany({ where: { ticketId: id } });
      return tx.busTicket.update({ where: { id }, data: { status: 'CANCELLED' }, include });
    }).then(async (cancelled) => {
      await PaymentService.refundFor('BUS_TICKET', id);
      return cancelled;
    });
  },
};
