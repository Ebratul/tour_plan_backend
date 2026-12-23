import { z } from 'zod';
import { idParam, listQuery } from '../../utils/validation';

const body = z.string().trim().min(2, 'Write a few words').max(3000);

export const ForumReplyValidation = {
  create: z.object({ body: z.object({ topicId: z.string().min(1), body }) }),
  update: z.object({ params: idParam, body: z.object({ body }) }),
  list: z.object({ query: listQuery.extend({ topicId: z.string().optional(), userId: z.string().optional() }) }),
  get: z.object({ params: idParam }),
};
