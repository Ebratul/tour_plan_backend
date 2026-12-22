import type { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { assertParentOwner, buildCrud, isAdmin } from '../../utils/crud';
import type { AuthUser } from '../../types/express';
import { seatLabels } from '../bus/bus.constant';
import type { SeatState, TripSearchQuery } from './bus-trip.interface';

const include = {
  bus: { select: { id: true, busNumber: true, type: true, rows: true, seatsPerRow: true, operator: { select: { id: true, name: true, phone: true, logo: true } } } },
  fromDistrict: { select: { id: true, name: true, slug: true } },
  toDistrict: { select: { id: true, name: true, slug: true } },
  _count: { select: { seats: true } },
} satisfies Prisma.BusTripInclude;

const crud = buildCrud({ model: 'busTrip', label: 'Bus trip', plainSearch: ['boardingPoint', 'droppingPoint'], filters: ['busId', 'status'], sortable: ['createdAt', 'departureAt', 'fare'], include });

const checkTimes = (data: Record<string, unknown>) => {
  if (data.fromDistrictId && data.fromDistrictId === data.toDistrictId) throw new AppError(400, 'From and to must be different', 'INVALID_ROUTE');
  if (data.departureAt && data.arrivalAt && new Date(String(data.arrivalAt)) <= new Date(String(data.departureAt))) {
    throw new AppError(400, 'Arrival must be after departure', 'INVALID_DATES');
  }
};

const withAvailability = <T extends { bus: { rows: number; seatsPerRow: number }; _count: { seats: number } }>(t: T) => ({
  ...t,
  totalSeats: t.bus.rows * t.bus.seatsPerRow,
  availableSeats: t.bus.rows * t.bus.seatsPerRow - t._count.seats,
});

/** Calendar day in Asia/Dhaka → UTC range. */
const dhakaDayRange = (date: string) => {
  const start = new Date(`${date}T00:00:00+06:00`);
  return { gte: start, lt: new Date(start.getTime() + 86_400_000) };
};

export const BusTripService = {
  ...crud,

  async list(q: TripSearchQuery, user?: AuthUser) {
    const scope = q.scope ?? 'public';
    if (scope === 'admin' && !isAdmin(user)) throw new AppError(403, 'Admin access required', 'FORBIDDEN');
    if (scope === 'mine' && !user) throw new AppError(401, 'Please log in to continue', 'UNAUTHENTICATED');
    const page = q.page ?? 1;
    const limit = Math.min(q.limit ?? 20, 100);
    const where: Prisma.BusTripWhereInput = {
      deletedAt: null,
      ...(scope === 'public' ? { status: 'SCHEDULED', departureAt: { gt: new Date() }, bus: { deletedAt: null, operator: { status: 'APPROVED', deletedAt: null } } } : {}),
      ...(scope === 'mine' ? { ownerId: user!.id } : {}),
      ...(q.from ? { fromDistrict: { OR: [{ slug: q.from }, { id: q.from }] } } : {}),
      ...(q.to ? { toDistrict: { OR: [{ slug: q.to }, { id: q.to }] } } : {}),
      ...(q.type ? { bus: { type: q.type } } : {}),
      ...(q.maxFare ? { fare: { lte: q.maxFare } } : {}),
    };
    if (q.date) where.departureAt = { ...(typeof where.departureAt === 'object' ? where.departureAt : {}), ...dhakaDayRange(q.date) };
    const orderBy = { [q.sortBy === 'fare' ? 'fare' : 'departureAt']: q.sortOrder ?? 'asc' };
    const [rows, total] = await Promise.all([
      prisma.busTrip.findMany({ where, include, orderBy, skip: (page - 1) * limit, take: limit }),
      prisma.busTrip.count({ where }),
    ]);
    return { data: rows.map(withAvailability), meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  },

  /** Bookable trips on a route that leave inside a time window, cheapest first. Used by the planner. */
  async between(fromDistrictId: string, toDistrictId: string, range: { gte: Date; lt: Date }, minSeats = 1) {
    const rows = await prisma.busTrip.findMany({
      where: {
        deletedAt: null, status: 'SCHEDULED', fromDistrictId, toDistrictId,
        departureAt: { gte: range.gte > new Date() ? range.gte : new Date(), lt: range.lt },
        bus: { deletedAt: null, operator: { status: 'APPROVED', deletedAt: null } },
      },
      include,
      orderBy: [{ fare: 'asc' }, { departureAt: 'asc' }],
      take: 30,
    });
    return rows.map(withAvailability).filter((t) => t.availableSeats >= minSeats);
  },

  async getOne(id: string) {
    const trip = await prisma.busTrip.findFirst({ where: { id, deletedAt: null }, include });
    if (!trip) throw new AppError(404, 'Trip not found', 'NOT_FOUND');
    return withAvailability(trip);
  },

  async seats(id: string): Promise<{ layout: SeatState[][]; trip: ReturnType<typeof withAvailability> }> {
    const trip = await BusTripService.getOne(id);
    const booked = new Set((await prisma.busTicketSeat.findMany({ where: { tripId: id }, select: { seatNo: true } })).map((s) => s.seatNo));
    return { trip, layout: seatLabels(trip.bus.rows, trip.bus.seatsPerRow).map((row) => row.map((seatNo) => ({ seatNo, booked: booked.has(seatNo) }))) };
  },

  async create(data: Record<string, unknown>, user?: AuthUser) {
    checkTimes(data);
    const bus = await assertParentOwner('bus', data.busId, user, 'Bus');
    return crud.create({ ...data, ownerId: bus.ownerId }, user);
  },

  async update(id: string, data: Record<string, unknown>, user?: AuthUser) {
    const existing = await prisma.busTrip.findFirst({ where: { id, deletedAt: null } });
    if (existing) checkTimes({ fromDistrictId: existing.fromDistrictId, toDistrictId: existing.toDistrictId, departureAt: existing.departureAt, arrivalAt: existing.arrivalAt, ...data });
    // operators may also change status of their own trips (depart / cancel)
    return crud.update(id, data, user);
  },
};
