import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { assertParentOwner, buildCrud, type ListQuery } from '../../utils/crud';
import { dhakaToday } from '../../utils/date';
import type { AuthUser } from '../../types/express';
import type { TodayInput } from './menu-item.interface';

const crud = buildCrud({
  model: 'menuItem',
  label: 'Menu item',
  localizedSearch: ['name'],
  filters: ['restaurantId', 'category', 'isAvailable'],
  sortable: ['createdAt', 'price'],
  include: { restaurant: { select: { id: true, name: true, slug: true } } },
});

export const MenuItemService = {
  ...crud,
  list: (q: ListQuery & { today?: string }, user?: AuthUser) =>
    crud.list(q, user, q.today === 'true' ? { todayDate: dhakaToday() } : {}),

  async create(data: Record<string, unknown>, user?: AuthUser) {
    const restaurant = await assertParentOwner('restaurant', data.restaurantId, user, 'Restaurant');
    return crud.create({ ...data, ownerId: restaurant.ownerId }, user);
  },

  /** Put an item on (or take it off) today's menu, optionally with a portion limit. */
  async setToday(id: string, input: TodayInput, user: AuthUser) {
    const item = await prisma.menuItem.findFirst({ where: { id, deletedAt: null } });
    if (!item) throw new AppError(404, 'Menu item not found', 'NOT_FOUND');
    crud.assertOwner(item as unknown as Record<string, unknown>, user);
    return prisma.menuItem.update({
      where: { id },
      data: input.onToday ? { todayDate: dhakaToday(), todayPortions: input.portions ?? null, soldToday: 0 } : { todayDate: null, todayPortions: null, soldToday: 0 },
    });
  },
};
