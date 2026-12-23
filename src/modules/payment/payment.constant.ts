export const PAYMENT_PURPOSES = ['HOTEL_BOOKING', 'BUS_TICKET', 'FOOD_ORDER', 'SHOP_ORDER'] as const;
export const PAYMENT_METHODS = ['BKASH', 'NAGAD', 'CARD'] as const;
/** DEMO pays instantly without money; the other two redirect to the real gateway. */
export const PAYMENT_GATEWAYS = ['BKASH', 'SSLCOMMERZ', 'DEMO'] as const;
export const PAYMENT_STATUSES = ['PENDING', 'PAID', 'FAILED', 'CANCELLED', 'REFUNDED', 'REFUND_PENDING'] as const;
/** States a confirmed gateway payment may still move to PAID from (a forged fail/cancel post must not hide a real payment). */
export const PAYABLE_STATES = ['PENDING', 'FAILED', 'CANCELLED'] as const;
