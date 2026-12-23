import type { z } from 'zod';
import type { ForumReplyValidation } from './forum-reply.validation';

export type CreateForumReplyInput = z.infer<typeof ForumReplyValidation.create>['body'];
export type UpdateForumReplyInput = z.infer<typeof ForumReplyValidation.update>['body'];
