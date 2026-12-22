import { prisma } from '../../config/prisma';
import type { DashboardStats } from './admin.interface';

const DAYS = 14;
const dayKey = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(d);

export const AdminService = {
  async dashboard(): Promise<DashboardStats> {
    const since = new Date(Date.now() - DAYS * 86_400_000);
    const todayStart = new Date(`${dayKey(new Date())}T00:00:00+06:00`);
    const notCancelled = { deletedAt: null, status: { not: 'CANCELLED' as const } };
    const [byRole, hotels, restaurants, homeKitchens, busOperators, hb, bt, fo, hbToday, btToday, foToday, hbSum, btSum, foSum, errors, hbRows, btRows, foRows, shops, so, soToday, soSum, soRows] =
      await Promise.all([
        prisma.user.groupBy({ by: ['role'], where: { deletedAt: null }, _count: true }),
        prisma.hotel.count({ where: { status: 'PENDING', deletedAt: null } }),
        prisma.restaurant.count({ where: { status: 'PENDING', deletedAt: null } }),
        prisma.homeKitchen.count({ where: { status: 'PENDING', deletedAt: null } }),
        prisma.busOperator.count({ where: { status: 'PENDING', deletedAt: null } }),
        prisma.hotelBooking.count({ where: notCancelled }),
        prisma.busTicket.count({ where: notCancelled }),
        prisma.foodOrder.count({ where: notCancelled }),
        prisma.hotelBooking.count({ where: { ...notCancelled, createdAt: { gte: todayStart } } }),
        prisma.busTicket.count({ where: { ...notCancelled, createdAt: { gte: todayStart } } }),
        prisma.foodOrder.count({ where: { ...notCancelled, createdAt: { gte: todayStart } } }),
        prisma.hotelBooking.aggregate({ _sum: { totalAmount: true }, where: notCancelled }),
        prisma.busTicket.aggregate({ _sum: { total: true }, where: notCancelled }),
        prisma.foodOrder.aggregate({ _sum: { total: true }, where: notCancelled }),
        prisma.log.count({ where: { level: 'ERROR', createdAt: { gte: new Date(Date.now() - 86_400_000) } } }),
        prisma.hotelBooking.findMany({ where: { ...notCancelled, createdAt: { gte: since } }, select: { createdAt: true } }),
        prisma.busTicket.findMany({ where: { ...notCancelled, createdAt: { gte: since } }, select: { createdAt: true } }),
        prisma.foodOrder.findMany({ where: { ...notCancelled, createdAt: { gte: since } }, select: { createdAt: true } }),
        prisma.shop.count({ where: { status: 'PENDING', deletedAt: null } }),
        prisma.shopOrder.count({ where: notCancelled }),
        prisma.shopOrder.count({ where: { ...notCancelled, createdAt: { gte: todayStart } } }),
        prisma.shopOrder.aggregate({ _sum: { total: true }, where: notCancelled }),
        prisma.shopOrder.findMany({ where: { ...notCancelled, createdAt: { gte: since } }, select: { createdAt: true } }),
      ]);

    const daily = Array.from({ length: DAYS }, (_, i) => ({ date: dayKey(new Date(Date.now() - (DAYS - 1 - i) * 86_400_000)), hotel: 0, bus: 0, food: 0, shop: 0 }));
    const bump = (rows: { createdAt: Date }[], key: 'hotel' | 'bus' | 'food' | 'shop') => {
      for (const r of rows) {
        const day = daily.find((d) => d.date === dayKey(r.createdAt));
        if (day) day[key] += 1;
      }
    };
    bump(hbRows, 'hotel');
    bump(btRows, 'bus');
    bump(foRows, 'food');
    bump(soRows, 'shop');

    const roles = Object.fromEntries(byRole.map((r) => [r.role, r._count]));
    return {
      users: { total: byRole.reduce((s, r) => s + r._count, 0), byRole: roles },
      pending: { hotels, restaurants, homeKitchens, busOperators, shops },
      bookings: { hotel: hb, bus: bt, food: fo, shop: so, today: hbToday + btToday + foToday + soToday },
      revenue: { hotel: hbSum._sum.totalAmount ?? 0, bus: btSum._sum.total ?? 0, food: foSum._sum.total ?? 0, shop: soSum._sum.total ?? 0 },
      errorsLast24h: errors,
      daily,
    };
  },

  async auditLogs(q: { page?: number; limit?: number; entity?: string }) {
    const page = q.page ?? 1;
    const limit = q.limit ?? 30;
    const where = q.entity ? { entity: q.entity } : {};
    const [data, total] = await Promise.all([
      prisma.auditLog.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: limit }),
      prisma.auditLog.count({ where }),
    ]);
    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  },
};
