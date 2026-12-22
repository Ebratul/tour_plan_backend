import { Router } from 'express';
import { auth, role } from '../../middlewares/auth';
import { validateRequest } from '../../middlewares/validateRequest';
import { HotelBookingController } from './hotel-booking.controller';
import { HotelBookingValidation } from './hotel-booking.validation';

const router = Router();
router.post('/', auth(), validateRequest(HotelBookingValidation.create), HotelBookingController.create);
router.get('/my', auth(), validateRequest(HotelBookingValidation.list), HotelBookingController.listMy);
// scope=mine → bookings for the manager's hotels, scope=admin → all
router.get('/', auth(), role('HOTEL_MANAGER'), validateRequest(HotelBookingValidation.list), HotelBookingController.list);
router.get('/:id', auth(), role('HOTEL_MANAGER'), HotelBookingController.getOne);
router.patch('/:id/cancel', auth(), HotelBookingController.cancel);
router.patch('/:id/status', auth(), role('HOTEL_MANAGER'), validateRequest(HotelBookingValidation.status), HotelBookingController.updateStatus);
router.delete('/:id', auth(), role('ADMIN'), HotelBookingController.remove);

export const HotelBookingRouter = router;
