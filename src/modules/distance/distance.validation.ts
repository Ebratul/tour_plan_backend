import { z } from 'zod';
import { PLACE_KINDS } from './distance.constant';

const placeKey = z
  .string()
  .trim()
  .regex(new RegExp(`^(${PLACE_KINDS.join('|')}):[A-Za-z0-9_-]{1,64}$`), 'Use <kind>:<slug>, e.g. destination:sajek');

export const DistanceValidation = {
  measure: z.object({
    query: z.object({ from: placeKey, to: placeKey }).refine((q) => q.from !== q.to, { message: 'Pick two different places', path: ['to'] }),
  }),
};
