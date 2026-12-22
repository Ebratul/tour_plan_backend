import bcrypt from 'bcryptjs';
import type { Prisma, Role, UserStatus } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import type { AuthUser } from '../../types/express';
import type { ListQuery } from '../../utils/crud';
import type { AdminUserInput, UpdateMeInput } from './user.interface';

const select = { id: true, name: true, email: true, phone: true, role: true, status: true, avatarUrl: true, preferredLanguage: true, createdAt: true, updatedAt: true } satisfies Prisma.UserSelect;

const audit = (admin: AuthUser, action: string, entityId: string) =>
  prisma.auditLog.create({ data: { adminId: admin.id, action, entity: 'User', entityId } }).catch(() => undefined);

export const UserService = {
  updateMe: (userId: string, input: UpdateMeInput) => prisma.user.update({ where: { id: userId }, data: input, select }),

  async list(query: ListQuery & { role?: Role; status?: UserStatus }) {
    const page = Number(query.page ?? 1);
    const limit = Math.min(Number(query.limit ?? 20), 100);
    const where: Prisma.UserWhereInput = {
      deletedAt: null,
      ...(query.role ? { role: query.role } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.searchTerm
        ? { OR: ['name', 'email', 'phone'].map((f) => ({ [f]: { contains: query.searchTerm, mode: 'insensitive' } })) }
        : {}),
    };
    const [data, total] = await Promise.all([
      prisma.user.findMany({ where, select, orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: limit }),
      prisma.user.count({ where }),
    ]);
    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  },

  async getOne(id: string) {
    const user = await prisma.user.findFirst({ where: { id, deletedAt: null }, select });
    if (!user) throw new AppError(404, 'User not found', 'NOT_FOUND');
    return user;
  },

  async create(input: AdminUserInput, admin: AuthUser) {
    const { password, ...rest } = input;
    const user = await prisma.user.create({ data: { ...rest, passwordHash: await bcrypt.hash(password ?? 'ChangeMe@123', 12) }, select });
    await audit(admin, 'CREATE', user.id);
    return user;
  },

  async update(id: string, input: Partial<AdminUserInput>, admin: AuthUser) {
    const { password, ...rest } = input;
    if (id === admin.id && rest.role && rest.role !== 'ADMIN') throw new AppError(400, 'You cannot remove your own admin role', 'SELF_DEMOTE');
    const user = await prisma.user.update({ where: { id }, data: { ...rest, ...(password ? { passwordHash: await bcrypt.hash(password, 12) } : {}) }, select });
    await audit(admin, 'UPDATE', id);
    return user;
  },

  async setStatus(id: string, status: UserStatus, admin: AuthUser) {
    if (id === admin.id) throw new AppError(400, 'You cannot block yourself', 'SELF_BLOCK');
    const user = await prisma.user.update({ where: { id }, data: { status }, select });
    if (status === 'BLOCKED') await prisma.refreshToken.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } });
    await audit(admin, `STATUS_${status}`, id);
    return user;
  },

  async remove(id: string, admin: AuthUser) {
    if (id === admin.id) throw new AppError(400, 'You cannot delete yourself', 'SELF_DELETE');
    await prisma.user.update({ where: { id }, data: { deletedAt: new Date(), status: 'BLOCKED' } });
    await audit(admin, 'DELETE', id);
    return { id };
  },
};
