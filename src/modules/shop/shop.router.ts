import { Router } from 'express';
import { mountCrud } from '../../utils/crudRoutes';
import { listingStatuses } from '../../utils/validation';
import { ShopController } from './shop.controller';
import { ShopValidation } from './shop.validation';

const router = Router();
mountCrud(router, ShopController, ShopValidation, { writeRoles: ['SHOP_OWNER'], statuses: listingStatuses });

export const ShopRouter = router;
