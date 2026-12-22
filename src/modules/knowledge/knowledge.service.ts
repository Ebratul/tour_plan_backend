import { buildCrud } from '../../utils/crud';

export const KnowledgeService = buildCrud({
  model: 'knowledgeDoc',
  label: 'Knowledge document',
  plainSearch: ['title', 'content'],
  filters: ['isActive'],
  sortable: ['createdAt', 'title'],
  ownerField: null,
});
