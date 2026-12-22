import { z } from 'zod';
import { dateString, idParam, listQuery } from '../../utils/validation';
import { PREFERENCES, TOUR_PLAN_STATUSES } from './tour-plan.constant';

const plan = {
  origin: z.string().trim().min(1, 'Pick where you start'),
  destination: z.string().trim().min(1, 'Pick a destination'),
  startDate: dateString,
  endDate: dateString,
  travellers: z.coerce.number().int().min(1).max(20),
  budget: z.coerce.number().int().min(1000, 'Budget must be at least 1,000 BDT').max(10_000_000),
  preferences: z.array(z.enum(PREFERENCES)).max(5).default([]),
  outboundTripId: z.string().optional(),
  returnTripId: z.string().optional(),
  roomId: z.string().optional(),
};

export const TourPlanValidation = {
  suggest: z.object({ body: z.object(plan) }),
  create: z.object({ body: z.object({ ...plan, title: z.string().trim().min(2).max(80).optional() }) }),
  update: z.object({ params: idParam, body: z.object({ title: z.string().trim().min(2).max(80) }) }),
  list: z.object({ query: listQuery.extend({ status: z.enum(TOUR_PLAN_STATUSES).optional() }) }),
  status: z.object({ params: idParam, body: z.object({ status: z.enum(TOUR_PLAN_STATUSES) }) }),
};
