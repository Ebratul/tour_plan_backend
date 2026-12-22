import { Router } from 'express';
import { mountCrud } from '../../utils/crudRoutes';
import { BusController } from './bus.controller';
import { BusValidation } from './bus.validation';

const router = Router();
mountCrud(router, BusController, BusValidation, { writeRoles: ['BUS_OPERATOR'] });

export const BusRouter = router;
