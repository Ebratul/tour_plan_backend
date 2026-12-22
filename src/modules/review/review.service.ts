import type { Review, ReviewTarget } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { buildCrud, isAdmin, type ListQuery } from '../../utils/crud';
import { dhakaToday } from '../../utils/date';
import type { AuthUser } from '../../types/express';
import { NotificationService } from '../notification/notification.service';
import { TARGET_MODEL } from './review.constant';
import type { CreateReviewInput, Eligibility, ReviewSummary } from './review.interface';

const include = { user: { select: { id: true, name: true, avatarUrl: true } } };

const crud = buildCrud({
  model: 'review',
  label: 'Review',
  ownerField: 'userId',
  plainSearch: ['comment'],
  filters: ['targetType', 'targetId', 'status'],
  sortable: ['createdAt', 'rating'],
  include,
  hasStatus: true,
});

interface TargetDelegate {
  findFirst(args: unknown): Promise<{ id: string; ownerId?: string; districtId?: string; name?: unknown } | null>;
  update(args: unknown): Promise<unknown>;
}
const delegate = (type: ReviewTarget) => (prisma as unknown as Record<string, TargetDelegate>)[TARGET_MODEL[type]]!;

const loadTarget = async (type: ReviewTarget, id: string) => {
  const target = await delegate(type).findFirst({ where: { id, deletedAt: null } });
  if (!target) throw new AppError(404, 'Nothing to review here', 'NOT_FOUND');
  return target;
};

/** Has the user actually stayed, eaten, bought, travelled or visited? */
const hasCompletedVisit = async (type: ReviewTarget, targetId: string, userId: string, districtId?: string) => {
  switch (type) {
    case 'HOTEL':
      return !!(await prisma.hotelBooking.findFirst({ where: { userId, hotelId: targetId, deletedAt: null, status: { in: ['CONFIRMED', 'COMPLETED'] }, checkIn: { lte: dhakaToday() } } }));
    case 'RESTAURANT':
    case 'HOME_KITCHEN':
      return !!(await prisma.foodOrder.findFirst({ where: { userId, vendorId: targetId, deletedAt: null, status: 'DELIVERED' } }));
    case 'SHOP':
      return !!(await prisma.shopOrder.findFirst({ where: { userId, shopId: targetId, deletedAt: null, status: 'DELIVERED' } }));
    case 'BUS_OPERATOR':
      return !!(await prisma.busTicket.findFirst({
        where: { userId, deletedAt: null, status: { in: ['CONFIRMED', 'COMPLETED'] }, trip: { departureAt: { lt: new Date() }, bus: { operatorId: targetId } } },
      }));
    case 'DESTINATION': {
      const [mark, plan] = await Promise.all([
        districtId ? prisma.travelMark.findFirst({ where: { userId, districtId, status: 'VISITED' } }) : null,
        prisma.tourPlan.findFirst({ where: { userId, destinationId: targetId, status: 'COMPLETED', deletedAt: null } }),
      ]);
      return !!(mark || plan);
    }
  }
};

/** Recompute avgRating / reviewCount on the reviewed listing from visible reviews. */
const refreshRating = async (type: ReviewTarget, targetId: string) => {
  const agg = await prisma.review.aggregate({ where: { targetType: type, targetId, status: 'VISIBLE', deletedAt: null }, _avg: { rating: true }, _count: true });
  await delegate(type).update({ where: { id: targetId }, data: { avgRating: Math.round((agg._avg.rating ?? 0) * 10) / 10, reviewCount: agg._count } });
};

const own = async (id: string, user: AuthUser) => {
  const review = await prisma.review.findFirst({ where: { id, deletedAt: null } });
  if (!review) throw new AppError(404, 'Review not found', 'NOT_FOUND');
  if (review.userId !== user.id && !isAdmin(user)) throw new AppError(403, 'This review is not yours', 'NOT_OWNER');
  return review;
};

export const ReviewService = {
  ...crud,

  /** Public list hides hidden reviews; admins pass scope=admin to see all. */
  async list(query: ListQuery, user?: AuthUser) {
    const extra = query.scope === 'admin' ? {} : { status: 'VISIBLE' };
    return crud.list({ ...query, scope: query.scope === 'admin' ? 'admin' : undefined }, user, extra, query.scope !== 'admin');
  },

  async getOne(id: string, user?: AuthUser) {
    const review = await prisma.review.findFirst({ where: { id, deletedAt: null }, include });
    if (!review || (review.status === 'HIDDEN' && review.userId !== user?.id && !isAdmin(user))) throw new AppError(404, 'Review not found', 'NOT_FOUND');
    return review;
  },

  async summary(targetType: ReviewTarget, targetId: string): Promise<ReviewSummary> {
    const rows = await prisma.review.groupBy({ by: ['rating'], where: { targetType, targetId, status: 'VISIBLE', deletedAt: null }, _count: true });
    const distribution = [1, 2, 3, 4, 5].map((r) => rows.find((x) => x.rating === r)?._count ?? 0);
    const count = distribution.reduce((a, b) => a + b, 0);
    const average = count ? Math.round((distribution.reduce((s, n, i) => s + n * (i + 1), 0) / count) * 10) / 10 : 0;
    return { average, count, distribution };
  },

  async eligibility(targetType: ReviewTarget, targetId: string, user?: AuthUser): Promise<Eligibility> {
    if (!user) return { eligible: false, reason: 'LOGIN' };
    const target = await loadTarget(targetType, targetId);
    if (target.ownerId === user.id) return { eligible: false, reason: 'OWN_LISTING' };
    const review = await prisma.review.findFirst({ where: { userId: user.id, targetType, targetId, deletedAt: null } });
    if (review) return { eligible: false, reason: 'ALREADY_REVIEWED', review };
    const visited = await hasCompletedVisit(targetType, targetId, user.id, target.districtId);
    return visited ? { eligible: true } : { eligible: false, reason: 'NO_COMPLETED_VISIT' };
  },

  async create(input: CreateReviewInput, user: AuthUser): Promise<Review> {
    const check = await ReviewService.eligibility(input.targetType, input.targetId, user);
    if (check.reason === 'OWN_LISTING') throw new AppError(403, 'You cannot review your own listing', 'OWN_LISTING');
    if (check.reason === 'ALREADY_REVIEWED') throw new AppError(409, 'You already reviewed this. Edit your review instead', 'ALREADY_REVIEWED');
    if (!check.eligible) throw new AppError(422, 'You can review after your stay, trip or delivered order', 'NOT_ELIGIBLE');

    const data = { rating: input.rating, comment: input.comment, status: 'VISIBLE' as const, deletedAt: null };
    const review = await prisma.review.upsert({
      where: { userId_targetType_targetId: { userId: user.id, targetType: input.targetType, targetId: input.targetId } },
      create: { userId: user.id, targetType: input.targetType, targetId: input.targetId, rating: input.rating, comment: input.comment },
      update: data, // a review the user deleted earlier comes back with the new text
      include,
    });
    await refreshRating(input.targetType, input.targetId);
    const target = await loadTarget(input.targetType, input.targetId);
    if (target.ownerId) {
      NotificationService.notify(target.ownerId, {
        type: 'REVIEW',
        title: { en: `New ${input.rating}★ review`, bn: `নতুন ${input.rating}★ রিভিউ` },
        body: { en: input.comment.slice(0, 120), bn: input.comment.slice(0, 120) },
      });
    }
    return review;
  },

  async update(id: string, data: { rating?: number; comment?: string }, user?: AuthUser) {
    if (!user) throw new AppError(401, 'Please log in to continue', 'UNAUTHENTICATED');
    const review = await own(id, user);
    const updated = await prisma.review.update({ where: { id }, data: { rating: data.rating, comment: data.comment }, include });
    await refreshRating(review.targetType, review.targetId);
    return updated;
  },

  async remove(id: string, user?: AuthUser) {
    if (!user) throw new AppError(401, 'Please log in to continue', 'UNAUTHENTICATED');
    const review = await own(id, user);
    const result = await crud.remove(id, user);
    await refreshRating(review.targetType, review.targetId);
    return result;
  },

  async setStatus(id: string, status: string, user?: AuthUser) {
    const updated = (await crud.setStatus(id, status, user)) as Review;
    await refreshRating(updated.targetType, updated.targetId);
    return updated;
  },
};
