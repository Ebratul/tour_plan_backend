import { buildCrud } from '../../utils/crud';
import { uniqueSlug } from '../../utils/slug';
import type { AuthUser } from '../../types/express';

const crud = buildCrud({
  model: 'busOperator',
  label: 'Bus operator',
  plainSearch: ['name', 'counterAddress'],
  filters: ['status'],
  sortable: ['createdAt', 'name'],
  hasSlug: true,
  hasStatus: true,
  publicWhere: { status: 'APPROVED' },
});

export const BusOperatorService = {
  ...crud,
  create: (data: Record<string, unknown>, user?: AuthUser) => crud.create({ ...data, slug: data.slug || uniqueSlug(String(data.name)) }, user),
};
