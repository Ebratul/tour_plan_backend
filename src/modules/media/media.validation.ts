import { z } from 'zod';

export const MediaValidation = {
  remove: z.object({ params: z.object({ name: z.string().max(200).regex(/^[\w.-]+(?:\/[\w.-]+)*$/).refine((n) => !n.split('/').includes('..'), 'Invalid name') }) }),
};
