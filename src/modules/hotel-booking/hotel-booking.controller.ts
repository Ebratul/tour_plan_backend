import { catchAsync } from '../../utils/catchAsync';
import { crudController } from '../../utils/crudController';
import { sendResponse } from '../../utils/sendResponse';
import { HotelBookingService } from './hotel-booking.service';

export const HotelBookingController = {
  ...crudController(HotelBookingService, 'Hotel booking'),
  create: catchAsync(async (req, res) => sendResponse(res, { statusCode: 201, message: 'Room booked', data: await HotelBookingService.create(req.body, req.user!) })),
  listMy: catchAsync(async (req, res) => {
    const { data, meta } = await HotelBookingService.listMy(req.query, req.user!);
    sendResponse(res, { message: 'Bookings retrieved', data, meta });
  }),
  cancel: catchAsync(async (req, res) => sendResponse(res, { message: 'Booking cancelled', data: await HotelBookingService.cancel(String(req.params.id), req.user!) })),
  updateStatus: catchAsync(async (req, res) =>
    sendResponse(res, { message: 'Booking updated', data: await HotelBookingService.updateStatus(String(req.params.id), req.body.status, req.user!) }),
  ),
};
