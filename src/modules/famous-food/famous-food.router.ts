import { Router } from 'express';
import { mountCrud } from '../../utils/crudRoutes';
import { FamousFoodController } from './famous-food.controller';
import { FamousFoodValidation } from './famous-food.validation';

const router = Router();
mountCrud(router, FamousFoodController, FamousFoodValidation, { writeRoles: ['ADMIN'] });

export const FamousFoodRouter = router;
