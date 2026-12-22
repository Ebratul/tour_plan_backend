import { assertParentOwner, buildCrud } from '../../utils/crud';
import type { AuthUser } from '../../types/express';

const crud = buildCrud({
  model: 'bus',
  label: 'Bus',
  plainSearch: ['busNumber'],
  filters: ['operatorId', 'type'],
  sortable: ['createdAt', 'busNumber'],
  include: { operator: { select: { id: true, name: true } } },
});

export const BusService = {
  ...crud,
  async create(data: Record<string, unknown>, user?: AuthUser) {
    const operator = await assertParentOwner('busOperator', data.operatorId, user, 'Bus operator');
    return crud.create({ ...data, ownerId: operator.ownerId }, user);
  },
};
