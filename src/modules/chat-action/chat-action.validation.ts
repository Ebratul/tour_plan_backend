import { z } from 'zod';
import { dateString, idParam, listQuery } from '../../utils/validation';
import { CHAT_ACTION_STATUSES } from './chat-action.constant';

const seat = z.string().trim().toUpperCase().regex(/^[A-Z]\d{1,2}$/, 'Invalid seat');

export const ChatActionValidation = {
  /** Called by the assistant (internal key) for the signed-in user it is talking to. */
  propose: z.object({
    body: z.discriminatedUnion('kind', [
      z.object({
        kind: z.literal('BUS_TICKET'), userId: z.string().min(1),
        tripId: z.string().min(1), seats: z.array(seat).min(1).max(10),
        passengerName: z.string().trim().min(2).max(80).optional(), phone: z.string().trim().regex(/^\+?\d{10,14}$/).optional(),
      }),
      z.object({
        kind: z.literal('HOTEL_BOOKING'), userId: z.string().min(1),
        roomId: z.string().min(1), checkIn: dateString, checkOut: dateString,
        units: z.coerce.number().int().min(1).max(20).default(1), guests: z.coerce.number().int().min(1).max(60),
      }),
      z.object({
        kind: z.literal('TOUR_PLAN'), userId: z.string().min(1),
        origin: z.string().trim().min(1), destination: z.string().trim().min(1), startDate: dateString, endDate: dateString,
        travellers: z.coerce.number().int().min(1).max(20), budget: z.coerce.number().int().min(1000).max(10_000_000),
      }),
    ]),
  }),
  byId: z.object({ params: idParam }),
  list: z.object({ query: listQuery.extend({ status: z.enum(CHAT_ACTION_STATUSES).optional(), kind: z.string().optional(), userId: z.string().optional() }) }),
  status: z.object({ params: idParam, body: z.object({ status: z.literal('CANCELLED') }) }),
};
