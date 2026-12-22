import { z } from 'zod';

export const MediaValidation = {
  remove: z.object({ params: z.object({ name: z.string().regex(/^[\w.-]+$/) }) }),
};
