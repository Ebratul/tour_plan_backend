import { z } from 'zod';
import { dateString, idParam, listQuery } from '../../utils/validation';

export const BOOKING_STATUSES = ['PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED'] as const;

export const HotelBookingValidation = {
  create: z.object({
    body: z.object({
      roomId: z.string().min(1),
      checkIn: dateString,
      checkOut: dateString,
      units: z.coerce.number().int().min(1).max(20).default(1),
      guests: z.coerce.number().int().min(1).max(60),
      guestName: z.string().trim().min(2).optional(),
      guestPhone: z.string().trim().regex(/^\+?\d{10,14}$/, 'Enter a valid phone number').optional(),
      tourPlanId: z.string().optional(),
    }),
  }),
  list: z.object({ query: listQuery.extend({ status: z.enum(BOOKING_STATUSES).optional(), hotelId: z.string().optional() }) }),
  status: z.object({ params: idParam, body: z.object({ status: z.enum(BOOKING_STATUSES) }) }),
};
