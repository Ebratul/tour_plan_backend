import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { buildCrud, isAdmin, type ListQuery } from '../../utils/crud';
import type { AuthUser } from '../../types/express';
import { NotificationService } from '../notification/notification.service';
import type { CreateForumReplyInput, UpdateForumReplyInput } from './forum-reply.interface';

const include = {
  user: { select: { id: true, name: true, avatarUrl: true } },
  topic: { select: { id: true, title: true, status: true } },
};

const crud = buildCrud({
  model: 'forumReply',
  label: 'Forum reply',
  ownerField: 'userId',
  plainSearch: ['body'],
  filters: ['topicId', 'userId'],
  sortable: ['createdAt'],
  defaultOrder: [{ createdAt: 'asc' }],
  publicWhere: { topic: { status: { in: ['OPEN', 'CLOSED'] }, deletedAt: null } },
  include,
});

export const ForumReplyService = {
  ...crud,

  list: (query: ListQuery, user?: AuthUser) => crud.list(query, user),

  async create(input: CreateForumReplyInput, user: AuthUser) {
    const topic = await prisma.forumTopic.findFirst({ where: { id: input.topicId, deletedAt: null } });
    if (!topic || (topic.status === 'HIDDEN' && !isAdmin(user))) throw new AppError(404, 'Topic not found', 'NOT_FOUND');
    if (topic.status === 'CLOSED' && !isAdmin(user)) throw new AppError(422, 'This topic is closed for replies', 'TOPIC_CLOSED');

    const reply = await prisma.$transaction(async (tx) => {
      const created = await tx.forumReply.create({ data: { topicId: topic.id, userId: user.id, body: input.body }, include });
      await tx.forumTopic.update({ where: { id: topic.id }, data: { replyCount: { increment: 1 }, lastPostAt: created.createdAt } });
      return created;
    });

    if (topic.userId !== user.id) {
      NotificationService.notify(topic.userId, {
        type: 'FORUM',
        title: { en: 'New reply to your topic', bn: 'আপনার প্রশ্নে নতুন উত্তর' },
        body: { en: topic.title, bn: topic.title },
        href: `/forum/${topic.id}`,
      });
    }
    return reply;
  },

  update: (id: string, input: UpdateForumReplyInput, user?: AuthUser) => crud.update(id, input, user),

  async remove(id: string, user?: AuthUser) {
    const reply = await prisma.forumReply.findFirst({ where: { id, deletedAt: null } });
    if (!reply) throw new AppError(404, 'Forum reply not found', 'NOT_FOUND');
    const result = await crud.remove(id, user);
    await prisma.forumTopic.updateMany({ where: { id: reply.topicId, replyCount: { gt: 0 } }, data: { replyCount: { decrement: 1 } } });
    return result;
  },

  setStatus: () => Promise.reject(new AppError(400, 'Replies have no status', 'BAD_REQUEST')),
};
