import { prisma } from '../../config/prisma';
import { buildCrud } from '../../utils/crud';
import { dhakaToday } from '../../utils/date';
import { uniqueSlug } from '../../utils/slug';
import type { AuthUser } from '../../types/express';

const crud = buildCrud({
  model: 'homeKitchen',
  label: 'Home kitchen',
  localizedSearch: ['name'],
  plainSearch: ['address'],
  filters: ['destinationId', 'status'],
  sortable: ['createdAt', 'avgRating'],
  hasSlug: true,
  hasStatus: true,
  publicWhere: { status: 'APPROVED' },
  include: { destination: { select: { id: true, name: true, slug: true } } },
});

export const HomeKitchenService = {
  ...crud,
  getOne: async (idOrSlug: string, user?: AuthUser) => {
    const kitchen = await crud.getOne(idOrSlug, user);
    const dishes = await prisma.dish.findMany({ where: { kitchenId: String(kitchen.id), deletedAt: null, date: { gte: dhakaToday() } }, orderBy: [{ date: 'asc' }, { mealType: 'asc' }] });
    return { ...kitchen, dishes };
  },
  create: (data: Record<string, unknown>, user?: AuthUser) =>
    crud.create({ ...data, slug: data.slug || uniqueSlug((data.name as { en: string }).en) }, user),
};
