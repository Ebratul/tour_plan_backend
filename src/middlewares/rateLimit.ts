import { rateLimit } from 'express-rate-limit';

const options = { standardHeaders: 'draft-8' as const, legacyHeaders: false, message: { success: false, message: 'Too many requests. Please wait a moment', errorCode: 'RATE_LIMITED', errors: [] } };

export const globalLimiter = rateLimit({ windowMs: 15 * 60_000, limit: 1000, ...options });
export const authLimiter = rateLimit({ windowMs: 60_000, limit: 10, ...options });
export const chatLimiter = rateLimit({ windowMs: 60_000, limit: 20, ...options });
