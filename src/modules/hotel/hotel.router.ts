import { Router } from 'express';
import { mountCrud } from '../../utils/crudRoutes';
import { listingStatuses } from '../../utils/validation';
import { HotelController } from './hotel.controller';
import { HotelValidation } from './hotel.validation';

const router = Router();
mountCrud(router, HotelController, HotelValidation, { writeRoles: ['HOTEL_MANAGER'], statuses: listingStatuses });

export const HotelRouter = router;
