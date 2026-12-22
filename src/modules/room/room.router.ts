import { Router } from 'express';
import { validateRequest } from '../../middlewares/validateRequest';
import { mountCrud } from '../../utils/crudRoutes';
import { RoomController } from './room.controller';
import { RoomValidation } from './room.validation';

const router = Router();
router.get('/:id/availability', validateRequest(RoomValidation.availability), RoomController.availability);
mountCrud(router, RoomController, RoomValidation, { writeRoles: ['HOTEL_MANAGER'] });

export const RoomRouter = router;
