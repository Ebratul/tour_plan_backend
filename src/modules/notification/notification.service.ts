import type { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { buildCrud, type ListQuery } from '../../utils/crud';
import { logger } from '../../utils/logger';
import type { AuthUser } from '../../types/express';
import type { BroadcastInput, NotifyInput } from './notification.interface';

const crud = buildCrud({
  model: 'notification',
  label: 'Notification',
  ownerField: 'userId',
  filters: ['type'],
  sortable: ['createdAt'],
  include: { user: { select: { id: true, name: true, email: true } } },
  privateRead: true,
});

export const NotificationService = {
  ...crud,

  /** Fire-and-forget: a failed notification must never break the action that triggered it. */
  notify(userId: string, input: NotifyInput) {
    void prisma.notification
      .create({ data: { userId, type: input.type, title: input.title as unknown as Prisma.InputJsonValue, body: input.body as unknown as Prisma.InputJsonValue, href: input.href } })
      .catch((err: unknown) => logger.warn({ err, userId, type: input.type }, 'notification failed'));
  },

  async listMy(query: ListQuery & { unread?: string }, user: AuthUser) {
    const extra = query.unread === 'true' ? { readAt: null } : {};
    const [result, unread] = await Promise.all([
      crud.list({ ...query, limit: query.limit ?? 20 }, user, { userId: user.id, ...extra }, true),
      prisma.notification.count({ where: { userId: user.id, readAt: null, deletedAt: null } }),
    ]);
    return { ...result, unread };
  },

  async markRead(id: string, user: AuthUser) {
    const { count } = await prisma.notification.updateMany({ where: { id, userId: user.id, deletedAt: null }, data: { readAt: new Date() } });
    if (!count) throw new AppError(404, 'Notification not found', 'NOT_FOUND');
    return { id };
  },

  async markAllRead(user: AuthUser) {
    const { count } = await prisma.notification.updateMany({ where: { userId: user.id, readAt: null, deletedAt: null }, data: { readAt: new Date() } });
    return { updated: count };
  },

  /** Admin announcement to every active user, or to one role. */
  async broadcast(input: BroadcastInput) {
    const users = await prisma.user.findMany({
      where: { deletedAt: null, status: 'ACTIVE', ...(input.audience === 'ALL' ? {} : { role: input.audience }) },
      select: { id: true },
    });
    const { count } = await prisma.notification.createMany({
      data: users.map((u) => ({ userId: u.id, type: input.type, title: input.title as unknown as Prisma.InputJsonValue, body: input.body as unknown as Prisma.InputJsonValue, href: input.href })),
    });
    return { sent: count };
  },
};
