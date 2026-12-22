import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { buildCrud, isAdmin } from '../../utils/crud';
import { dhakaToday, nightsBetween, toDateOnly } from '../../utils/date';
import { SettingService } from '../setting/setting.service';
import { bookedUnits } from '../room/room.service';
import type { AuthUser } from '../../types/express';
import type { CreateHotelBookingInput } from './hotel-booking.interface';

const include = {
  hotel: { select: { id: true, name: true, slug: true, address: true, images: true, phone: true } },
  room: { select: { id: true, title: true, type: true } },
  user: { select: { id: true, name: true, email: true } },
};

const crud = buildCrud({ model: 'hotelBooking', label: 'Hotel booking', plainSearch: ['guestName', 'guestPhone'], filters: ['status', 'hotelId'], sortable: ['createdAt', 'checkIn'], include, privateRead: true });

export const HotelBookingService = {
  ...crud,

  async create(input: CreateHotelBookingInput, user: AuthUser) {
    const checkIn = toDateOnly(input.checkIn);
    const checkOut = toDateOnly(input.checkOut);
    const nights = nightsBetween(checkIn, checkOut);
    if (checkIn < dhakaToday()) throw new AppError(400, 'Check-in date is in the past', 'INVALID_DATES');
    if (nights < 1) throw new AppError(400, 'Check-out must be after check-in', 'INVALID_DATES');
    const maxNights = SettingService.getCached<number>('max_stay_nights', 30);
    if (nights > maxNights) throw new AppError(400, `A stay can be at most ${maxNights} nights`, 'INVALID_DATES');

    const room = await prisma.room.findFirst({ where: { id: input.roomId, deletedAt: null }, include: { hotel: true } });
    if (!room || room.hotel.deletedAt || room.hotel.status !== 'APPROVED') throw new AppError(404, 'Room not found', 'NOT_FOUND');
    if (input.guests > room.capacity * input.units) {
      throw new AppError(422, `This room fits ${room.capacity} guests per unit. Book more units or another room`, 'CAPACITY_EXCEEDED');
    }

    const run = () =>
      prisma.$transaction(
        async (tx) => {
          const taken = await bookedUnits(room.id, checkIn, checkOut, tx as typeof prisma);
          if (taken + input.units > room.totalUnits) throw new AppError(409, 'This room is not available for these dates', 'ROOM_UNAVAILABLE');
          return tx.hotelBooking.create({
            data: {
              userId: user.id,
              hotelId: room.hotelId,
              roomId: room.id,
              ownerId: room.hotel.ownerId,
              checkIn,
              checkOut,
              units: input.units,
              guests: input.guests,
              nightlyPrice: room.pricePerNight,
              totalAmount: room.pricePerNight * nights * input.units,
              guestName: input.guestName ?? user.name,
              guestPhone: input.guestPhone ?? '',
              status: 'CONFIRMED',
            },
            include,
          });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );

    try {
      return await run();
    } catch (err) {
      // serialization conflict from a parallel booking: retry once, the re-check decides
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2034') return run();
      throw err;
    }
  },

  /** Tourist sees own bookings; hotel manager sees bookings of own hotels (scope=mine uses ownerId). */
  listMy: (query: Record<string, unknown>, user: AuthUser) => crud.list(query, user, { userId: user.id }, true),

  async cancel(id: string, user: AuthUser) {
    const booking = await prisma.hotelBooking.findFirst({ where: { id, deletedAt: null } });
    if (!booking) throw new AppError(404, 'Booking not found', 'NOT_FOUND');
    if (!isAdmin(user) && booking.userId !== user.id && booking.ownerId !== user.id) throw new AppError(403, 'This booking is not yours', 'NOT_OWNER');
    if (booking.status === 'CANCELLED' || booking.status === 'COMPLETED') throw new AppError(422, `Booking is already ${booking.status.toLowerCase()}`, 'CANNOT_CANCEL');
    if (booking.userId === user.id && !isAdmin(user) && booking.checkIn <= dhakaToday()) {
      throw new AppError(422, 'Bookings can be cancelled only before the check-in day', 'CANNOT_CANCEL');
    }
    return prisma.hotelBooking.update({ where: { id }, data: { status: 'CANCELLED' }, include });
  },

  async updateStatus(id: string, status: 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED', user: AuthUser) {
    const booking = await prisma.hotelBooking.findFirst({ where: { id, deletedAt: null } });
    if (!booking) throw new AppError(404, 'Booking not found', 'NOT_FOUND');
    if (!isAdmin(user) && booking.ownerId !== user.id) throw new AppError(403, 'This booking is not for your hotel', 'NOT_OWNER');
    return prisma.hotelBooking.update({ where: { id }, data: { status }, include });
  },
};
