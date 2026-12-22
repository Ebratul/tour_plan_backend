import { Router } from 'express';
import { mountCrud } from '../../utils/crudRoutes';
import { listingStatuses } from '../../utils/validation';
import { RestaurantController } from './restaurant.controller';
import { RestaurantValidation } from './restaurant.validation';

const router = Router();
mountCrud(router, RestaurantController, RestaurantValidation, { writeRoles: ['RESTAURANT_OWNER'], statuses: listingStatuses });

export const RestaurantRouter = router;
