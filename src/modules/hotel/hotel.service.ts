import type { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { buildCrud, type Scope } from '../../utils/crud';
import { AppError } from '../../utils/AppError';
import { uniqueSlug } from '../../utils/slug';
import type { AuthUser } from '../../types/express';
import type { HotelListQuery, HotelWithPrice } from './hotel.interface';

const crud = buildCrud({
  model: 'hotel',
  label: 'Hotel',
  hasSlug: true,
  hasStatus: true,
  publicWhere: { status: 'APPROVED' },
  detailInclude: {
    destination: { select: { id: true, name: true, slug: true } },
    rooms: { where: { deletedAt: null }, orderBy: { pricePerNight: 'asc' } },
  },
});

/** 0..1, higher is better: rating 50%, cheapness 35%, amenities 15%. */
const valueScore = (rating: number, price: number | null, maxPrice: number, amenities: number) =>
  (rating / 5) * 0.5 + (price === null || maxPrice === 0 ? 0 : 1 - price / maxPrice) * 0.35 + Math.min(amenities, 10) / 10 * 0.15;

export const HotelService = {
  ...crud,

  async list(q: HotelListQuery & { status?: string }, user?: AuthUser) {
    const scope: Scope = q.scope ?? 'public';
    if (scope === 'admin' && user?.role !== 'ADMIN') throw new AppError(403, 'Admin access required', 'FORBIDDEN');
    if (scope === 'mine' && !user) throw new AppError(401, 'Please log in to continue', 'UNAUTHENTICATED');
    const page = q.page ?? 1;
    const limit = Math.min(q.limit ?? 12, 100);
    const roomWhere: Prisma.RoomWhereInput = {
      deletedAt: null,
      ...(q.minPrice || q.maxPrice ? { pricePerNight: { ...(q.minPrice ? { gte: q.minPrice } : {}), ...(q.maxPrice ? { lte: q.maxPrice } : {}) } } : {}),
      ...(q.guests ? { capacity: { gte: q.guests } } : {}),
    };
    const hasRoomFilter = Boolean(q.minPrice || q.maxPrice || q.guests);
    const where: Prisma.HotelWhereInput = {
      deletedAt: null,
      ...(scope === 'public' ? { status: 'APPROVED' } : {}),
      ...(scope === 'mine' ? { ownerId: user!.id } : {}),
      ...(scope === 'admin' && q.status ? { status: q.status as Prisma.EnumListingStatusFilter['equals'] } : {}),
      ...(q.destinationId ? { destinationId: q.destinationId } : {}),
      ...(q.starRating ? { starRating: q.starRating } : {}),
      ...(hasRoomFilter ? { rooms: { some: roomWhere } } : {}),
      ...(q.searchTerm
        ? { OR: [{ name: { path: ['en'], string_contains: q.searchTerm } }, { name: { path: ['bn'], string_contains: q.searchTerm } }, { address: { contains: q.searchTerm, mode: 'insensitive' } }] }
        : {}),
    };
    const rows = await prisma.hotel.findMany({
      where,
      take: 300,
      orderBy: { createdAt: 'desc' },
      include: { destination: { select: { id: true, name: true, slug: true } }, rooms: { where: roomWhere, select: { pricePerNight: true, capacity: true } } },
    });
    const maxPrice = Math.max(0, ...rows.flatMap((h) => h.rooms.map((r) => r.pricePerNight)));
    const enriched: HotelWithPrice[] = rows.map((h) => {
      const minPrice = h.rooms.length ? Math.min(...h.rooms.map((r) => r.pricePerNight)) : null;
      return { ...h, minPrice, valueScore: Number(valueScore(h.avgRating || h.starRating, minPrice, maxPrice, h.amenities.length).toFixed(3)) };
    });
    const dir = q.sortOrder === 'asc' ? 1 : -1;
    const sortBy = q.sortBy ?? (scope === 'public' ? 'value' : 'createdAt');
    enriched.sort((a, b) => {
      if (sortBy === 'price') return ((a.minPrice ?? Infinity) - (b.minPrice ?? Infinity)) * (q.sortOrder === 'desc' ? -1 : 1);
      if (sortBy === 'rating') return (b.avgRating - a.avgRating) * (q.sortOrder === 'asc' ? -1 : 1);
      if (sortBy === 'value') return b.valueScore - a.valueScore;
      return (a.createdAt.getTime() - b.createdAt.getTime()) * dir;
    });
    const data = enriched.slice((page - 1) * limit, page * limit);
    return { data, meta: { page, limit, total: enriched.length, totalPages: Math.ceil(enriched.length / limit) } };
  },

  create(data: Record<string, unknown>, user?: AuthUser) {
    const name = data.name as { en: string } | undefined;
    return crud.create({ ...data, slug: data.slug || uniqueSlug(name?.en ?? 'hotel') }, user);
  },
};
