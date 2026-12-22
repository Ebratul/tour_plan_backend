import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from './AppError';
import type { AuthUser } from '../types/express';
import type { Meta } from './sendResponse';

export type Scope = 'public' | 'mine' | 'admin';
type Where = Record<string, unknown>;
type Data = Record<string, unknown>;

/** The subset of a Prisma model delegate the factory uses. */
interface Delegate {
  findMany(args: unknown): Promise<Data[]>;
  findFirst(args: unknown): Promise<Data | null>;
  count(args: unknown): Promise<number>;
  create(args: unknown): Promise<Data>;
  update(args: unknown): Promise<Data>;
}

export interface CrudOptions {
  /** Prisma delegate name, e.g. "hotel". */
  model: Prisma.TypeMap['meta']['modelProps'];
  /** Human label used in errors and audit logs. */
  label: string;
  /** Json { en, bn } fields searched by searchTerm. */
  localizedSearch?: string[];
  /** Plain string fields searched by searchTerm. */
  plainSearch?: string[];
  /** Query keys copied into `where` as exact matches. */
  filters?: string[];
  /** Fields allowed in sortBy. */
  sortable?: string[];
  /** Order used when the request gives no valid sortBy (default: newest first). */
  defaultOrder?: Record<string, 'asc' | 'desc'>[];
  /** Extra where for anonymous / public listing. */
  publicWhere?: Where;
  /** Prisma include for list and detail. */
  include?: Data;
  detailInclude?: Data;
  /** Column that holds the owner user id. null = admin-only writes. */
  ownerField?: string | null;
  /** Has a `slug` column usable in getOne. */
  hasSlug?: boolean;
  /** Has a `status` column managed only by admin. */
  hasStatus?: boolean;
  /** Fields a non-admin may never write. */
  protectedFields?: string[];
  /** Records are private: lists default to scope=mine and detail needs owner/buyer/admin. */
  privateRead?: boolean;
}

export interface ListQuery {
  page?: string | number;
  limit?: string | number;
  searchTerm?: string;
  sortBy?: string;
  sortOrder?: string;
  scope?: Scope;
  [key: string]: unknown;
}

const toNumber = (v: unknown, fallback: number) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
};

export const isAdmin = (user?: AuthUser) => user?.role === 'ADMIN';

const coerceFilter = (value: unknown) => {
  if (value === 'true') return true;
  if (value === 'false') return false;
  return value;
};

const LISTING_TEXT: Record<string, { en: string; bn: string }> = {
  APPROVED: { en: 'approved', bn: 'অনুমোদিত হয়েছে' },
  REJECTED: { en: 'rejected', bn: 'বাতিল হয়েছে' },
  BLOCKED: { en: 'blocked', bn: 'ব্লক করা হয়েছে' },
};
const listingName = (r: Data) => {
  const n = r.name;
  if (typeof n === 'string') return n;
  if (n && typeof n === 'object' && 'en' in n) return String((n as { en: unknown }).en);
  return '';
};

export const buildCrud = (opts: CrudOptions) => {
  const delegate = () => (prisma as unknown as Record<string, Delegate>)[opts.model] as Delegate;
  const ownerField = opts.ownerField === undefined ? 'ownerId' : opts.ownerField;
  const protectedFields = ['id', 'createdAt', 'updatedAt', 'deletedAt', ...(opts.protectedFields ?? [])];

  const scopeWhere = (scope: Scope, user?: AuthUser): Where => {
    if (scope === 'admin') {
      if (!isAdmin(user)) throw new AppError(403, 'Admin access required', 'FORBIDDEN');
      return {};
    }
    if (scope === 'mine') {
      if (!user) throw new AppError(401, 'Please log in to continue', 'UNAUTHENTICATED');
      if (!ownerField) throw new AppError(400, `${opts.label} has no owner`, 'BAD_SCOPE');
      return { [ownerField]: user.id };
    }
    return opts.publicWhere ?? {};
  };

  const searchWhere = (term?: string): Where => {
    const t = term?.trim();
    if (!t) return {};
    const or: Where[] = [];
    for (const f of opts.localizedSearch ?? []) {
      or.push({ [f]: { path: ['en'], string_contains: t } });
      or.push({ [f]: { path: ['bn'], string_contains: t } });
    }
    for (const f of opts.plainSearch ?? []) or.push({ [f]: { contains: t, mode: 'insensitive' } });
    return or.length ? { OR: or } : {};
  };

  const filterWhere = (query: ListQuery): Where => {
    const where: Where = {};
    for (const key of opts.filters ?? []) {
      const v = query[key];
      if (v !== undefined && v !== '') where[key] = coerceFilter(v);
    }
    return where;
  };

  const assertOwner = (record: Data, user?: AuthUser) => {
    if (isAdmin(user)) return;
    if (!user) throw new AppError(401, 'Please log in to continue', 'UNAUTHENTICATED');
    if (!ownerField || record[ownerField] !== user.id) {
      throw new AppError(403, `You can only manage your own ${opts.label.toLowerCase()}`, 'NOT_OWNER');
    }
  };

  const clean = (data: Data, user?: AuthUser) => {
    const out: Data = {};
    for (const [k, v] of Object.entries(data)) {
      if (protectedFields.includes(k)) continue;
      if (!isAdmin(user) && (k === ownerField || (opts.hasStatus && k === 'status'))) continue;
      out[k] = v;
    }
    return out;
  };

  const audit = async (user: AuthUser | undefined, action: string, entityId: string, before?: Data | null, after?: Data | null) => {
    if (!isAdmin(user) || !user) return;
    await prisma.auditLog
      .create({
        data: {
          adminId: user.id,
          action,
          entity: opts.label,
          entityId,
          before: before ? (JSON.parse(JSON.stringify(before)) as Prisma.InputJsonValue) : undefined,
          after: after ? (JSON.parse(JSON.stringify(after)) as Prisma.InputJsonValue) : undefined,
        },
      })
      .catch(() => undefined);
  };

  const service = {
    options: opts,

    async list(query: ListQuery, user?: AuthUser, extraWhere: Where = {}, bypassScope = false) {
      let scope: Scope = query.scope ?? 'public';
      if (opts.privateRead && scope === 'public' && !bypassScope) scope = 'mine';
      const page = toNumber(query.page, 1);
      const limit = Math.min(toNumber(query.limit, 12), 100);
      const sortBy = query.sortBy && (opts.sortable ?? ['createdAt']).includes(query.sortBy) ? query.sortBy : undefined;
      const sortOrder = query.sortOrder === 'asc' ? 'asc' : 'desc';
      const orderBy = sortBy ? { [sortBy]: sortOrder } : (opts.defaultOrder ?? { createdAt: sortOrder });
      const where: Where = {
        AND: [{ deletedAt: null }, bypassScope ? {} : scopeWhere(scope, user), searchWhere(query.searchTerm), filterWhere(query), extraWhere],
      };
      const [data, total] = await Promise.all([
        delegate().findMany({ where, include: opts.include, orderBy, skip: (page - 1) * limit, take: limit }),
        delegate().count({ where }),
      ]);
      const meta: Meta = { page, limit, total, totalPages: Math.ceil(total / limit) };
      return { data, meta };
    },

    async findRaw(idOrSlug: string) {
      const or: Where[] = [{ id: idOrSlug }];
      if (opts.hasSlug) or.push({ slug: idOrSlug });
      return delegate().findFirst({ where: { deletedAt: null, OR: or }, include: opts.detailInclude ?? opts.include });
    },

    async getOne(idOrSlug: string, user?: AuthUser) {
      const record = await service.findRaw(idOrSlug);
      if (!record) throw new AppError(404, `${opts.label} not found`, 'NOT_FOUND');
      const isOwner = !!user && !!ownerField && record[ownerField] === user.id;
      if (opts.privateRead && !isOwner && !isAdmin(user) && !(user && record.userId === user.id)) {
        throw new AppError(404, `${opts.label} not found`, 'NOT_FOUND');
      }
      if (opts.hasStatus && record.status !== 'APPROVED' && !isOwner && !isAdmin(user)) {
        throw new AppError(404, `${opts.label} not found`, 'NOT_FOUND');
      }
      return record;
    },

    async create(data: Data, user?: AuthUser) {
      if (!user) throw new AppError(401, 'Please log in to continue', 'UNAUTHENTICATED');
      if (!ownerField && !isAdmin(user)) throw new AppError(403, 'Admin access required', 'FORBIDDEN');
      const payload = clean(data, user);
      if (ownerField && !(isAdmin(user) && data[ownerField])) payload[ownerField] = user.id;
      const created = await delegate().create({ data: payload, include: opts.include });
      await audit(user, 'CREATE', String(created.id), null, created);
      return created;
    },

    async update(id: string, data: Data, user?: AuthUser) {
      const existing = await delegate().findFirst({ where: { id, deletedAt: null } });
      if (!existing) throw new AppError(404, `${opts.label} not found`, 'NOT_FOUND');
      if (!ownerField && !isAdmin(user)) throw new AppError(403, 'Admin access required', 'FORBIDDEN');
      assertOwner(existing, user);
      const updated = await delegate().update({ where: { id }, data: clean(data, user), include: opts.include });
      await audit(user, 'UPDATE', id, existing, updated);
      return updated;
    },

    async remove(id: string, user?: AuthUser) {
      const existing = await delegate().findFirst({ where: { id, deletedAt: null } });
      if (!existing) throw new AppError(404, `${opts.label} not found`, 'NOT_FOUND');
      if (!ownerField && !isAdmin(user)) throw new AppError(403, 'Admin access required', 'FORBIDDEN');
      assertOwner(existing, user);
      await delegate().update({ where: { id }, data: { deletedAt: new Date() } });
      await audit(user, 'DELETE', id, existing, null);
      return { id };
    },

    async setStatus(id: string, status: string, user?: AuthUser) {
      if (!isAdmin(user)) throw new AppError(403, 'Admin access required', 'FORBIDDEN');
      const existing = await delegate().findFirst({ where: { id, deletedAt: null } });
      if (!existing) throw new AppError(404, `${opts.label} not found`, 'NOT_FOUND');
      const updated = await delegate().update({ where: { id }, data: { status } });
      await audit(user, `STATUS_${status}`, id, existing, updated);
      const ownerId = ownerField ? existing[ownerField] : undefined;
      if (typeof ownerId === 'string' && ownerId !== user?.id && opts.hasStatus && status in LISTING_TEXT) {
        const text = LISTING_TEXT[status]!;
        await prisma.notification
          .create({ data: { userId: ownerId, type: 'LISTING', title: { en: `${opts.label} ${text.en}`, bn: `${opts.label} ${text.bn}` }, body: { en: listingName(existing), bn: listingName(existing) }, href: '/dashboard' } })
          .catch(() => undefined);
      }
      return updated;
    },

    assertOwner,
  };

  return service;
};

export type CrudService = ReturnType<typeof buildCrud>;

/** Verify that a parent record (e.g. the hotel of a room) belongs to the user. Returns the parent. */
export const assertParentOwner = async (
  model: Prisma.TypeMap['meta']['modelProps'],
  id: unknown,
  user: AuthUser | undefined,
  label: string,
) => {
  if (typeof id !== 'string') throw new AppError(400, `${label} is required`, 'VALIDATION_ERROR');
  const parent = await (prisma as unknown as Record<string, Delegate>)[model]!.findFirst({ where: { id, deletedAt: null } });
  if (!parent) throw new AppError(404, `${label} not found`, 'NOT_FOUND');
  if (!isAdmin(user) && parent.ownerId !== user?.id) throw new AppError(403, `This ${label.toLowerCase()} is not yours`, 'NOT_OWNER');
  return parent;
};
