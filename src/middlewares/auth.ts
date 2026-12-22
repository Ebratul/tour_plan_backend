import type { RequestHandler } from 'express';
import { createHash, timingSafeEqual } from 'node:crypto';
import jwt from 'jsonwebtoken';
import type { Role } from '@prisma/client';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';
import type { AuthUser } from '../types/express';

const readToken = (header?: string) => (header?.startsWith('Bearer ') ? header.slice(7) : undefined);

/** Require a valid access token. With `optional`, a missing token is allowed. */
export const auth =
  (options: { optional?: boolean } = {}): RequestHandler =>
  async (req, _res, next) => {
    const token = readToken(req.headers.authorization);
    if (!token) return options.optional ? next() : next(new AppError(401, 'Please log in to continue', 'UNAUTHENTICATED'));
    try {
      const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as { sub: string };
      const user = await prisma.user.findFirst({
        where: { id: payload.sub, deletedAt: null },
        select: { id: true, role: true, email: true, name: true, status: true },
      });
      if (!user) return next(new AppError(401, 'Account not found', 'UNAUTHENTICATED'));
      if (user.status === 'BLOCKED') return next(new AppError(403, 'This account is blocked', 'ACCOUNT_BLOCKED'));
      req.user = { id: user.id, role: user.role, email: user.email, name: user.name } satisfies AuthUser;
      next();
    } catch {
      if (options.optional) return next();
      next(new AppError(401, 'Session expired. Please log in again', 'TOKEN_INVALID'));
    }
  };

export const role =
  (...roles: Role[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user) return next(new AppError(401, 'Please log in to continue', 'UNAUTHENTICATED'));
    if (req.user.role !== 'ADMIN' && !roles.includes(req.user.role)) {
      return next(new AppError(403, 'You do not have permission for this action', 'FORBIDDEN'));
    }
    next();
  };

export const internalAuth: RequestHandler = (req, _res, next) => {
  const sent = req.headers['x-internal-key'];
  // compare digests so the check takes the same time whatever was sent
  const digest = (v: string) => createHash('sha256').update(v).digest();
  if (typeof sent !== 'string' || !timingSafeEqual(digest(sent), digest(env.INTERNAL_API_KEY))) {
    return next(new AppError(401, 'Invalid internal key', 'UNAUTHENTICATED'));
  }
  next();
};
