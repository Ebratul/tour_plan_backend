import type { z } from 'zod';
import type { ForumTopicValidation } from './forum-topic.validation';

export type CreateForumTopicInput = z.infer<typeof ForumTopicValidation.create>['body'];
export type UpdateForumTopicInput = z.infer<typeof ForumTopicValidation.update>['body'];

export interface ForumListQuery {
  page?: number;
  limit?: number;
  searchTerm?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  scope?: 'public' | 'mine' | 'admin';
  kind?: 'QUESTION' | 'TRIP' | 'STORY';
  destinationId?: string;
  status?: 'OPEN' | 'CLOSED' | 'HIDDEN';
  /** Only trips that have not started yet. */
  upcoming?: string;
  /** Topics the user started or joined. */
  joined?: string;
}
