import { Router } from 'express';
import { mountCrud } from '../../utils/crudRoutes';
import { listingStatuses } from '../../utils/validation';
import { HomeKitchenController } from './home-kitchen.controller';
import { HomeKitchenValidation } from './home-kitchen.validation';

const router = Router();
mountCrud(router, HomeKitchenController, HomeKitchenValidation, { writeRoles: ['HOME_COOK'], statuses: listingStatuses });

export const HomeKitchenRouter = router;
