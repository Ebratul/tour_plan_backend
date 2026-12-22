import type { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { logToDb } from '../../utils/logger';
import type { ExternalLog, LogQuery } from './log.interface';

export const LogService = {
  async list(q: LogQuery) {
    const page = q.page ?? 1;
    const limit = q.limit ?? 50;
    const where: Prisma.LogWhereInput = {
      ...(q.level ? { level: q.level } : {}),
      ...(q.source ? { source: q.source } : {}),
      ...(q.statusCode ? { statusCode: q.statusCode } : {}),
      ...(q.from || q.to ? { createdAt: { ...(q.from ? { gte: new Date(q.from) } : {}), ...(q.to ? { lte: new Date(q.to) } : {}) } } : {}),
      ...(q.searchTerm
        ? { OR: [{ message: { contains: q.searchTerm, mode: 'insensitive' } }, { path: { contains: q.searchTerm, mode: 'insensitive' } }] }
        : {}),
    };
    const [data, total] = await Promise.all([
      prisma.log.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: limit }),
      prisma.log.count({ where }),
    ]);
    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  },

  async stats() {
    const since = new Date(Date.now() - 24 * 3600_000);
    const [byLevel, bySource, total] = await Promise.all([
      prisma.log.groupBy({ by: ['level'], where: { createdAt: { gte: since } }, _count: true }),
      prisma.log.groupBy({ by: ['source'], where: { createdAt: { gte: since } }, _count: true }),
      prisma.log.count(),
    ]);
    return {
      last24h: Object.fromEntries(byLevel.map((l) => [l.level, l._count])),
      sources: Object.fromEntries(bySource.map((s) => [s.source, s._count])),
      total,
    };
  },

  async getOne(id: string) {
    const log = await prisma.log.findUnique({ where: { id } });
    if (!log) throw new AppError(404, 'Log not found', 'NOT_FOUND');
    return log;
  },

  async remove(id: string) {
    await prisma.log.delete({ where: { id } });
    return { id };
  },

  async clear(olderThanDays?: number) {
    const where = olderThanDays ? { createdAt: { lt: new Date(Date.now() - olderThanDays * 86_400_000) } } : {};
    const { count } = await prisma.log.deleteMany({ where });
    return { deleted: count };
  },

  record(entry: ExternalLog, meta: { source: string; ip?: string; userId?: string }) {
    logToDb({ ...entry, source: entry.source ?? meta.source, ip: meta.ip, userId: meta.userId });
  },
};
