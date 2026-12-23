import type { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { buildCrud, isAdmin, type ListQuery } from '../../utils/crud';
import { dhakaToday, toDateOnly } from '../../utils/date';
import type { AuthUser } from '../../types/express';
import { NotificationService } from '../notification/notification.service';
import type { CreateForumTopicInput, ForumListQuery, UpdateForumTopicInput } from './forum-topic.interface';

const person = { select: { id: true, name: true, avatarUrl: true } } as const;

const include = {
  user: person,
  destination: { select: { id: true, slug: true, name: true, coverImage: true } },
  replies: { where: { deletedAt: null }, orderBy: { createdAt: 'desc' }, take: 1, select: { createdAt: true, user: { select: { id: true, name: true } } } },
} satisfies Prisma.ForumTopicInclude;

const crud = buildCrud({
  model: 'forumTopic',
  label: 'Forum topic',
  ownerField: 'userId',
  plainSearch: ['title', 'body'],
  filters: ['kind', 'destinationId', 'status'],
  sortable: ['lastPostAt', 'createdAt', 'replyCount', 'memberCount', 'startDate'],
  defaultOrder: [{ isPinned: 'desc' }, { lastPostAt: 'desc' }],
  publicWhere: { status: { in: ['OPEN', 'CLOSED'] } },
  include,
  protectedFields: ['replyCount', 'memberCount', 'lastPostAt', 'isPinned'],
});

/** Prisma wants Date objects for @db.Date columns; null clears the value, undefined leaves it. */
const dates = <T extends { startDate?: string | null; endDate?: string | null }>(input: T) => ({
  ...input,
  ...(input.startDate !== undefined ? { startDate: input.startDate ? toDateOnly(input.startDate) : null } : {}),
  ...(input.endDate !== undefined ? { endDate: input.endDate ? toDateOnly(input.endDate) : null } : {}),
});

const assertDestination = async (id?: string | null) => {
  if (!id) return;
  const found = await prisma.destination.findFirst({ where: { id, deletedAt: null }, select: { id: true } });
  if (!found) throw new AppError(404, 'Destination not found', 'NOT_FOUND');
};

const loadVisible = async (id: string, user?: AuthUser) => {
  const topic = await prisma.forumTopic.findFirst({ where: { id, deletedAt: null } });
  if (!topic || (topic.status === 'HIDDEN' && !isAdmin(user) && topic.userId !== user?.id)) {
    throw new AppError(404, 'Topic not found', 'NOT_FOUND');
  }
  return topic;
};

export const ForumTopicService = {
  ...crud,

  async list(query: ForumListQuery, user?: AuthUser) {
    const extra: Prisma.ForumTopicWhereInput[] = [];
    if (query.upcoming === 'true') extra.push({ kind: 'TRIP', startDate: { gte: dhakaToday() } });
    if (query.joined === 'true') {
      if (!user) throw new AppError(401, 'Please log in to continue', 'UNAUTHENTICATED');
      extra.push({ OR: [{ userId: user.id }, { members: { some: { userId: user.id } } }] });
    }
    // A public status filter may narrow to OPEN or CLOSED but never reveal HIDDEN topics.
    const q = { ...query } as ListQuery;
    if ((query.scope ?? 'public') === 'public' && query.status === 'HIDDEN') delete q.status;
    return crud.list(q, user, extra.length ? { AND: extra } : {});
  },

  async getOne(id: string, user?: AuthUser) {
    await loadVisible(id, user);
    const topic = await prisma.forumTopic.findUniqueOrThrow({
      where: { id },
      include: {
        user: person,
        destination: { select: { id: true, slug: true, name: true, coverImage: true } },
        replies: { where: { deletedAt: null }, orderBy: { createdAt: 'asc' }, take: 200, include: { user: person } },
        members: { orderBy: { createdAt: 'asc' }, include: { user: person } },
      },
    });
    return { ...topic, joined: !!user && topic.members.some((m) => m.userId === user.id) };
  },

  async create(input: CreateForumTopicInput, user: AuthUser) {
    await assertDestination(input.destinationId);
    if (input.kind === 'TRIP' && input.startDate && toDateOnly(input.startDate) < dhakaToday()) {
      throw new AppError(400, 'The trip cannot start in the past', 'VALIDATION_ERROR', [{ path: 'startDate', message: 'Pick today or a later date' }]);
    }
    const data = dates(input.kind === 'TRIP' ? input : { ...input, startDate: null, endDate: null, spots: null, budgetPerPerson: null });
    return crud.create(data as unknown as Record<string, unknown>, user);
  },

  async update(id: string, input: UpdateForumTopicInput, user?: AuthUser) {
    const topic = await loadVisible(id, user);
    crud.assertOwner(topic as unknown as Record<string, unknown>, user);
    if (input.isPinned !== undefined && !isAdmin(user)) throw new AppError(403, 'Only admins can pin topics', 'FORBIDDEN');
    await assertDestination(input.destinationId);
    if (input.spots != null && topic.kind === 'TRIP' && input.spots < topic.memberCount) {
      throw new AppError(422, `${topic.memberCount} people have already joined`, 'SPOTS_TOO_LOW');
    }
    const { isPinned, ...rest } = input;
    const data: Record<string, unknown> = dates(rest);
    if (isPinned !== undefined) data.isPinned = isPinned;
    const updated = await prisma.forumTopic.update({ where: { id }, data, include });
    if (isAdmin(user)) {
      await prisma.auditLog
        .create({ data: { adminId: user!.id, action: 'UPDATE', entity: 'Forum topic', entityId: id, after: JSON.parse(JSON.stringify(updated)) as Prisma.InputJsonValue } })
        .catch(() => undefined);
    }
    return updated;
  },

  /** Join a "travel together" trip. A row lock on the topic keeps memberCount within spots. */
  async join(id: string, user: AuthUser) {
    const topic = await loadVisible(id, user);
    if (topic.kind !== 'TRIP') throw new AppError(422, 'Only trips can be joined', 'NOT_A_TRIP');
    if (topic.userId === user.id) throw new AppError(422, 'You are the organiser of this trip', 'OWN_TRIP');
    if (topic.status !== 'OPEN') throw new AppError(422, 'This trip is closed', 'TOPIC_CLOSED');
    if (topic.startDate && topic.startDate < dhakaToday()) throw new AppError(422, 'This trip has already started', 'TRIP_STARTED');

    const result = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "ForumTopic" WHERE id = ${id} FOR UPDATE`;
      const fresh = await tx.forumTopic.findUniqueOrThrow({ where: { id } });
      const existing = await tx.forumMember.findUnique({ where: { topicId_userId: { topicId: id, userId: user.id } } });
      if (existing) throw new AppError(409, 'You have already joined', 'ALREADY_JOINED');
      if (fresh.spots != null && fresh.memberCount >= fresh.spots) throw new AppError(409, 'All spots are taken', 'TRIP_FULL');
      await tx.forumMember.create({ data: { topicId: id, userId: user.id } });
      return tx.forumTopic.update({ where: { id }, data: { memberCount: { increment: 1 } }, select: { id: true, memberCount: true, spots: true } });
    });

    NotificationService.notify(topic.userId, {
      type: 'FORUM',
      title: { en: 'Someone joined your trip', bn: 'আপনার ট্রিপে কেউ যোগ দিয়েছেন' },
      body: { en: topic.title, bn: topic.title },
      href: `/forum/${id}`,
    });
    return result;
  },

  async leave(id: string, user: AuthUser) {
    await loadVisible(id, user);
    return prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "ForumTopic" WHERE id = ${id} FOR UPDATE`;
      const { count } = await tx.forumMember.deleteMany({ where: { topicId: id, userId: user.id } });
      if (count === 0) throw new AppError(404, 'You have not joined this trip', 'NOT_JOINED');
      return tx.forumTopic.update({ where: { id }, data: { memberCount: { decrement: 1 } }, select: { id: true, memberCount: true, spots: true } });
    });
  },

  /** Admin view of forum activity for the sidebar: most answered open questions. */
  async top(limit = 5) {
    return prisma.forumTopic.findMany({
      where: { deletedAt: null, status: 'OPEN' },
      orderBy: [{ replyCount: 'desc' }, { lastPostAt: 'desc' }],
      take: limit,
      select: { id: true, title: true, kind: true, replyCount: true, memberCount: true, spots: true },
    });
  },
};
