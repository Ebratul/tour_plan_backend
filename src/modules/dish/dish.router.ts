import { Router } from 'express';
import { mountCrud } from '../../utils/crudRoutes';
import { DishController } from './dish.controller';
import { DishValidation } from './dish.validation';

const router = Router();
mountCrud(router, DishController, DishValidation, { writeRoles: ['HOME_COOK'] });

export const DishRouter = router;
