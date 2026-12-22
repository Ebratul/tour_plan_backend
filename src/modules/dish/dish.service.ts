import { AppError } from '../../utils/AppError';
import { assertParentOwner, buildCrud, type ListQuery } from '../../utils/crud';
import { dhakaToday, toDateOnly } from '../../utils/date';
import type { AuthUser } from '../../types/express';

const crud = buildCrud({
  model: 'dish',
  label: 'Dish',
  localizedSearch: ['name'],
  filters: ['kitchenId', 'mealType'],
  sortable: ['createdAt', 'date', 'price'],
  include: { kitchen: { select: { id: true, name: true, slug: true, status: true } } },
});

const normaliseDate = (data: Record<string, unknown>) => {
  if (data.date === undefined) return data;
  const date = toDateOnly(String(data.date));
  if (date < dhakaToday()) throw new AppError(400, 'Dish date cannot be in the past', 'INVALID_DATES');
  return { ...data, date };
};

export const DishService = {
  ...crud,
  /** today=true → only dishes cooked today from approved kitchens. */
  list: (q: ListQuery & { today?: string }, user?: AuthUser) =>
    crud.list(q, user, q.today === 'true' ? { date: dhakaToday(), kitchen: { status: 'APPROVED', deletedAt: null } } : {}),

  async create(data: Record<string, unknown>, user?: AuthUser) {
    const kitchen = await assertParentOwner('homeKitchen', data.kitchenId, user, 'Home kitchen');
    return crud.create({ ...normaliseDate({ date: data.date ?? dhakaToday().toISOString(), ...data }), ownerId: kitchen.ownerId }, user);
  },

  update: (id: string, data: Record<string, unknown>, user?: AuthUser) => crud.update(id, normaliseDate(data), user),
};
