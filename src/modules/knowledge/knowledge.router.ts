import { Router } from 'express';
import { mountCrud } from '../../utils/crudRoutes';
import { KnowledgeController } from './knowledge.controller';
import { KnowledgeValidation } from './knowledge.validation';

const router = Router();
mountCrud(router, KnowledgeController, KnowledgeValidation, { writeRoles: ['ADMIN'], publicRead: false });

export const KnowledgeRouter = router;
