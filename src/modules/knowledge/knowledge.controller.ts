import { crudController } from '../../utils/crudController';
import { KnowledgeService } from './knowledge.service';

export const KnowledgeController = crudController(KnowledgeService, 'Knowledge document');
