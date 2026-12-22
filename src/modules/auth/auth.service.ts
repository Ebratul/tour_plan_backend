import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import jwt, { type SignOptions } from 'jsonwebtoken';
import type { User } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { env } from '../../config/env';
import { AppError } from '../../utils/AppError';
import type { AuthResult, LoginInput, RegisterInput } from './auth.interface';

const hash = (token: string) => crypto.createHash('sha256').update(token).digest('hex');
const REFRESH_MS = 7 * 86_400_000;

const publicUser = (u: User) => ({ id: u.id, name: u.name, email: u.email, role: u.role, avatarUrl: u.avatarUrl, preferredLanguage: u.preferredLanguage });

const issueTokens = async (user: User): Promise<AuthResult> => {
  const accessToken = jwt.sign({ sub: user.id, role: user.role }, env.JWT_ACCESS_SECRET, { expiresIn: env.JWT_ACCESS_EXPIRES_IN as SignOptions['expiresIn'] });
  const refreshToken = crypto.randomBytes(48).toString('hex');
  await prisma.refreshToken.create({ data: { userId: user.id, tokenHash: hash(refreshToken), expiresAt: new Date(Date.now() + REFRESH_MS) } });
  return { accessToken, refreshToken, user: publicUser(user) };
};

export const AuthService = {
  async register(input: RegisterInput) {
    const exists = await prisma.user.findFirst({ where: { OR: [{ email: input.email }, ...(input.phone ? [{ phone: input.phone }] : [])] } });
    if (exists) throw new AppError(409, 'An account with this email or phone already exists', 'DUPLICATE_ACCOUNT');
    const user = await prisma.user.create({
      data: { name: input.name, email: input.email, phone: input.phone, role: input.role, passwordHash: await bcrypt.hash(input.password, 12) },
    });
    return issueTokens(user);
  },

  async login(input: LoginInput) {
    const user = await prisma.user.findFirst({ where: { email: input.email, deletedAt: null } });
    if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
      throw new AppError(401, 'Email or password is incorrect', 'INVALID_CREDENTIALS');
    }
    if (user.status === 'BLOCKED') throw new AppError(403, 'This account is blocked. Contact support', 'ACCOUNT_BLOCKED');
    return issueTokens(user);
  },

  async refresh(token?: string) {
    if (!token) throw new AppError(401, 'Please log in again', 'NO_REFRESH_TOKEN');
    const stored = await prisma.refreshToken.findUnique({ where: { tokenHash: hash(token) }, include: { user: true } });
    if (!stored || stored.expiresAt < new Date()) throw new AppError(401, 'Please log in again', 'TOKEN_INVALID');
    if (stored.revokedAt) {
      // reuse of a rotated token: revoke every session of this user
      await prisma.refreshToken.updateMany({ where: { userId: stored.userId, revokedAt: null }, data: { revokedAt: new Date() } });
      throw new AppError(401, 'Session ended for security. Please log in again', 'TOKEN_REUSED');
    }
    if (stored.user.status === 'BLOCKED' || stored.user.deletedAt) throw new AppError(403, 'This account is blocked', 'ACCOUNT_BLOCKED');
    await prisma.refreshToken.update({ where: { id: stored.id }, data: { revokedAt: new Date() } });
    return issueTokens(stored.user);
  },

  async logout(token?: string) {
    if (token) await prisma.refreshToken.updateMany({ where: { tokenHash: hash(token), revokedAt: null }, data: { revokedAt: new Date() } });
  },

  async me(userId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new AppError(404, 'Account not found', 'NOT_FOUND');
    return { ...publicUser(user), phone: user.phone };
  },

  async changePassword(userId: string, oldPassword: string, newPassword: string) {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (!(await bcrypt.compare(oldPassword, user.passwordHash))) throw new AppError(400, 'Current password is incorrect', 'INVALID_CREDENTIALS');
    await prisma.user.update({ where: { id: userId }, data: { passwordHash: await bcrypt.hash(newPassword, 12) } });
    await prisma.refreshToken.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });
  },
};
