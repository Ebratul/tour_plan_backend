import { Router } from 'express';
import { mountCrud } from '../../utils/crudRoutes';
import { DestinationController } from './destination.controller';
import { DestinationValidation } from './destination.validation';

const router = Router();
mountCrud(router, DestinationController, DestinationValidation, { writeRoles: ['ADMIN'] });

export const DestinationRouter = router;
