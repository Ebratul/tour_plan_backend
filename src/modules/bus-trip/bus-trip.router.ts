import { Router } from 'express';
import { mountCrud } from '../../utils/crudRoutes';
import { BusTripController } from './bus-trip.controller';
import { BusTripValidation } from './bus-trip.validation';

const router = Router();
router.get('/:id/seats', BusTripController.seats);
mountCrud(router, BusTripController, BusTripValidation, { writeRoles: ['BUS_OPERATOR'] });

export const BusTripRouter = router;
