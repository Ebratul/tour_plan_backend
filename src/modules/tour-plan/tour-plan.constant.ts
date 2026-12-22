export const TOUR_PLAN_STATUSES = ['DRAFT', 'BOOKED', 'COMPLETED', 'CANCELLED'] as const;
export const PREFERENCES = ['beach', 'hill', 'food', 'family', 'budget'] as const;
/** Plans in these states can still take new bookings. */
export const OPEN_STATUSES = ['DRAFT', 'BOOKED'] as const;
