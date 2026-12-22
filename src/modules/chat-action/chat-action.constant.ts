export const CHAT_ACTION_KINDS = ['BUS_TICKET', 'HOTEL_BOOKING', 'TOUR_PLAN'] as const;
export const CHAT_ACTION_STATUSES = ['PENDING', 'CONFIRMED', 'CANCELLED', 'EXPIRED', 'FAILED'] as const;
/** How long a proposed booking waits for the user's confirmation. */
export const CHAT_ACTION_TTL_MS = 15 * 60_000;
