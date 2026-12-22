import { buildCrud } from '../../utils/crud';

export const FamousFoodService = buildCrud({
  model: 'famousFood',
  label: 'Famous food',
  localizedSearch: ['name'],
  filters: ['destinationId'],
  ownerField: null,
  include: { destination: { select: { id: true, name: true, slug: true } } },
});
