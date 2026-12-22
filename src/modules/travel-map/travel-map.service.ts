import type { MarkStatus } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import type { ListQuery } from '../../utils/crud';
import type { AuthUser } from '../../types/express';
import type { MapStats } from './travel-map.interface';

const districtSelect = { id: true, slug: true, name: true, division: true } as const;

const findDistrict = async (idOrSlug: string) => {
  const district = await prisma.district.findFirst({ where: { deletedAt: null, OR: [{ id: idOrSlug }, { slug: idOrSlug }] }, select: districtSelect });
  if (!district) throw new AppError(404, 'District not found', 'NOT_FOUND');
  return district;
};

/** Visited beats planned beats wishlist: an automatic mark never downgrades what the user set. */
const RANK: Record<MarkStatus, number> = { WISHLIST: 0, PLANNED: 1, VISITED: 2 };

export const TravelMapService = {
  async my(user: AuthUser) {
    const [marks, districts] = await Promise.all([
      prisma.travelMark.findMany({ where: { userId: user.id }, include: { district: { select: districtSelect } }, orderBy: { updatedAt: 'desc' } }),
      prisma.district.findMany({ where: { deletedAt: null }, select: { id: true, division: true } }),
    ]);
    const divisions = new Map<string, { visited: number; total: number }>();
    for (const d of districts) divisions.set(d.division, { visited: 0, total: (divisions.get(d.division)?.total ?? 0) + 1 });
    for (const m of marks) if (m.status === 'VISITED') divisions.get(m.district.division)!.visited += 1;
    const count = (s: MarkStatus) => marks.filter((m) => m.status === s).length;
    const stats: MapStats = {
      totalDistricts: districts.length,
      visited: count('VISITED'),
      planned: count('PLANNED'),
      wishlist: count('WISHLIST'),
      byDivision: [...divisions].map(([division, v]) => ({ division, ...v })).sort((a, b) => a.division.localeCompare(b.division)),
    };
    return { marks, stats };
  },

  async mark(districtKey: string, status: MarkStatus, user: AuthUser) {
    const district = await findDistrict(districtKey);
    const visitedAt = status === 'VISITED' ? new Date() : null;
    return prisma.travelMark.upsert({
      where: { userId_districtId: { userId: user.id, districtId: district.id } },
      create: { userId: user.id, districtId: district.id, status, visitedAt },
      update: { status, visitedAt },
      include: { district: { select: districtSelect } },
    });
  },

  async unmark(districtKey: string, user: AuthUser) {
    const district = await findDistrict(districtKey);
    await prisma.travelMark.deleteMany({ where: { userId: user.id, districtId: district.id } });
    return { districtId: district.id };
  },

  /** Used by the planner: raise a mark (wishlist → planned → visited) without lowering one. */
  async raise(userId: string, districtId: string, status: MarkStatus) {
    const existing = await prisma.travelMark.findUnique({ where: { userId_districtId: { userId, districtId } } });
    if (existing && RANK[existing.status] >= RANK[status]) return existing;
    const visitedAt = status === 'VISITED' ? new Date() : null;
    return prisma.travelMark.upsert({ where: { userId_districtId: { userId, districtId } }, create: { userId, districtId, status, visitedAt }, update: { status, visitedAt } });
  },

  /** Admin: every user's marks. */
  async list(query: ListQuery & { status?: MarkStatus }) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(Math.max(1, Number(query.limit) || 20), 100);
    const term = query.searchTerm?.trim();
    const where = {
      ...(query.status ? { status: query.status } : {}),
      ...(term ? { OR: [{ user: { name: { contains: term, mode: 'insensitive' as const } } }, { district: { slug: { contains: term.toLowerCase() } } }] } : {}),
    };
    const [data, total] = await Promise.all([
      prisma.travelMark.findMany({ where, include: { district: { select: districtSelect }, user: { select: { id: true, name: true, email: true } } }, orderBy: { updatedAt: 'desc' }, skip: (page - 1) * limit, take: limit }),
      prisma.travelMark.count({ where }),
    ]);
    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  },

  async remove(id: string) {
    const { count } = await prisma.travelMark.deleteMany({ where: { id } });
    if (!count) throw new AppError(404, 'Mark not found', 'NOT_FOUND');
    return { id };
  },
};
