import { Router } from 'express';
import { mountCrud } from '../../utils/crudRoutes';
import { AttractionController } from './attraction.controller';
import { AttractionValidation } from './attraction.validation';

const router = Router();
mountCrud(router, AttractionController, AttractionValidation, { writeRoles: ['ADMIN'] });

export const AttractionRouter = router;
