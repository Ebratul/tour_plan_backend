import { Router } from 'express';
import { mountCrud } from '../../utils/crudRoutes';
import { listingStatuses } from '../../utils/validation';
import { BusOperatorController } from './bus-operator.controller';
import { BusOperatorValidation } from './bus-operator.validation';

const router = Router();
mountCrud(router, BusOperatorController, BusOperatorValidation, { writeRoles: ['BUS_OPERATOR'], statuses: listingStatuses });

export const BusOperatorRouter = router;
