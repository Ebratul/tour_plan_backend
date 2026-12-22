export const REVIEW_TARGETS = ['HOTEL', 'RESTAURANT', 'HOME_KITCHEN', 'SHOP', 'BUS_OPERATOR', 'DESTINATION'] as const;
export const REVIEW_STATUSES = ['VISIBLE', 'HIDDEN'] as const;

/** Prisma delegate that holds avgRating / reviewCount for each target type. */
export const TARGET_MODEL = {
  HOTEL: 'hotel',
  RESTAURANT: 'restaurant',
  HOME_KITCHEN: 'homeKitchen',
  SHOP: 'shop',
  BUS_OPERATOR: 'busOperator',
  DESTINATION: 'destination',
} as const;
