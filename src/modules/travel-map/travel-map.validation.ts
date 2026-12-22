import { z } from 'zod';
import { listQuery } from '../../utils/validation';

const district = z.object({ district: z.string().min(1) });

export const TravelMapValidation = {
  mark: z.object({ params: district, body: z.object({ status: z.enum(['WISHLIST', 'PLANNED', 'VISITED']) }) }),
  unmark: z.object({ params: district }),
  list: z.object({ query: listQuery.extend({ status: z.enum(['WISHLIST', 'PLANNED', 'VISITED']).optional() }) }),
};
