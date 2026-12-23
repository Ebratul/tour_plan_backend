import { z } from 'zod';
import { dateString, idParam, listQuery, money } from '../../utils/validation';
import { FORUM_KINDS, FORUM_STATUSES, OWNER_STATUSES } from './forum-topic.constant';

const base = {
  title: z.string().trim().min(5, 'Use at least 5 characters').max(140),
  body: z.string().trim().min(10, 'Write a little more').max(5000),
  destinationId: z.string().min(1).nullish(),
  startDate: dateString.nullish(),
  endDate: dateString.nullish(),
  spots: z.coerce.number().int().min(1).max(50).nullish(),
  budgetPerPerson: money.max(10_000_000).nullish(),
};

const datesInOrder = (v: { startDate?: string | null; endDate?: string | null }) =>
  !v.startDate || !v.endDate || v.endDate.slice(0, 10) >= v.startDate.slice(0, 10);

export const ForumTopicValidation = {
  create: z.object({
    body: z
      .object({ kind: z.enum(FORUM_KINDS).default('QUESTION'), ...base })
      .refine((v) => v.kind !== 'TRIP' || !!v.startDate, { path: ['startDate'], message: 'Pick a start date for the trip' })
      .refine((v) => v.kind !== 'TRIP' || !!v.spots, { path: ['spots'], message: 'How many people can join?' })
      .refine(datesInOrder, { path: ['endDate'], message: 'End date must be on or after the start date' }),
  }),
  update: z.object({
    params: idParam,
    body: z
      .object({
        title: base.title.optional(),
        body: base.body.optional(),
        destinationId: base.destinationId,
        startDate: base.startDate,
        endDate: base.endDate,
        spots: base.spots,
        budgetPerPerson: base.budgetPerPerson,
        status: z.enum(OWNER_STATUSES).optional(),
        isPinned: z.boolean().optional(),
      })
      .refine(datesInOrder, { path: ['endDate'], message: 'End date must be on or after the start date' }),
  }),
  list: z.object({
    query: listQuery.extend({
      kind: z.enum(FORUM_KINDS).optional(),
      destinationId: z.string().optional(),
      status: z.enum(FORUM_STATUSES).optional(),
      upcoming: z.enum(['true', 'false']).optional(),
      joined: z.enum(['true', 'false']).optional(),
    }),
  }),
  get: z.object({ params: idParam }),
  status: z.object({ params: idParam, body: z.object({ status: z.enum(FORUM_STATUSES) }) }),
};
