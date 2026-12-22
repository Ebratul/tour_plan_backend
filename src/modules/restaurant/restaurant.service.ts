import { prisma } from '../../config/prisma';
import { buildCrud } from '../../utils/crud';
import { dhakaToday } from '../../utils/date';
import { uniqueSlug } from '../../utils/slug';
import type { AuthUser } from '../../types/express';

const crud = buildCrud({
  model: 'restaurant',
  label: 'Restaurant',
  localizedSearch: ['name'],
  plainSearch: ['address'],
  filters: ['destinationId', 'status'],
  sortable: ['createdAt', 'avgRating'],
  hasSlug: true,
  hasStatus: true,
  publicWhere: { status: 'APPROVED' },
  include: { destination: { select: { id: true, name: true, slug: true } } },
});

export const RestaurantService = {
  ...crud,
  getOne: async (idOrSlug: string, user?: AuthUser) => {
    const restaurant = await crud.getOne(idOrSlug, user);
    const menuItems = await prisma.menuItem.findMany({ where: { restaurantId: String(restaurant.id), deletedAt: null }, orderBy: [{ category: 'asc' }, { createdAt: 'asc' }] });
    const today = dhakaToday().getTime();
    return { ...restaurant, menuItems: menuItems.map((m) => ({ ...m, onTodayMenu: m.todayDate?.getTime() === today })) };
  },
  create: (data: Record<string, unknown>, user?: AuthUser) =>
    crud.create({ ...data, slug: data.slug || uniqueSlug((data.name as { en: string }).en) }, user),
};
