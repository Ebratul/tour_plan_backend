import { buildCrud } from '../../utils/crud';

export const AttractionService = buildCrud({
  model: 'attraction',
  label: 'Attraction',
  localizedSearch: ['name'],
  filters: ['destinationId', 'type'],
  sortable: ['createdAt', 'entryFee'],
  ownerField: null,
  include: { destination: { select: { id: true, name: true, slug: true } } },
});
