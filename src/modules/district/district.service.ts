import { buildCrud } from '../../utils/crud';

export const DistrictService = buildCrud({
  model: 'district',
  label: 'District',
  localizedSearch: ['name'],
  plainSearch: ['slug', 'division'],
  filters: ['division'],
  sortable: ['createdAt', 'slug', 'division'],
  ownerField: null,
  hasSlug: true,
});
