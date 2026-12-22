import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { assertParentOwner, buildCrud } from '../../utils/crud';
import { toDateOnly } from '../../utils/date';
import type { AuthUser } from '../../types/express';
import type { Availability } from './room.interface';

const crud = buildCrud({
  model: 'room',
  label: 'Room',
  localizedSearch: ['title'],
  filters: ['hotelId', 'type'],
  sortable: ['createdAt', 'pricePerNight', 'capacity'],
  include: { hotel: { select: { id: true, name: true, slug: true } } },
});

/** Units already taken for a date range (bookings that overlap and are not cancelled). */
export const bookedUnits = async (roomId: string, checkIn: Date, checkOut: Date, tx = prisma) => {
  const agg = await tx.hotelBooking.aggregate({
    _sum: { units: true },
    where: { roomId, deletedAt: null, status: { in: ['PENDING', 'CONFIRMED'] }, checkIn: { lt: checkOut }, checkOut: { gt: checkIn } },
  });
  return agg._sum.units ?? 0;
};

export const RoomService = {
  ...crud,

  async create(data: Record<string, unknown>, user?: AuthUser) {
    const hotel = await assertParentOwner('hotel', data.hotelId, user, 'Hotel');
    return crud.create({ ...data, ownerId: hotel.ownerId }, user);
  },

  async availability(roomId: string, checkInRaw: string, checkOutRaw: string): Promise<Availability> {
    const room = await prisma.room.findFirst({ where: { id: roomId, deletedAt: null } });
    if (!room) throw new AppError(404, 'Room not found', 'NOT_FOUND');
    const checkIn = toDateOnly(checkInRaw);
    const checkOut = toDateOnly(checkOutRaw);
    if (checkOut <= checkIn) throw new AppError(400, 'Check-out must be after check-in', 'INVALID_DATES');
    const booked = await bookedUnits(roomId, checkIn, checkOut);
    return { roomId, totalUnits: room.totalUnits, bookedUnits: booked, available: Math.max(0, room.totalUnits - booked) };
  },
};
