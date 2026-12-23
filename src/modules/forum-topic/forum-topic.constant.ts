export const FORUM_KINDS = ['QUESTION', 'TRIP', 'STORY'] as const;
export const FORUM_STATUSES = ['OPEN', 'CLOSED', 'HIDDEN'] as const;
/** Statuses a topic owner may set; HIDDEN is for admins only. */
export const OWNER_STATUSES = ['OPEN', 'CLOSED'] as const;
