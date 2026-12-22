import { catchAsync } from '../../utils/catchAsync';
import { crudController } from '../../utils/crudController';
import { sendResponse } from '../../utils/sendResponse';
import { BusTripService } from './bus-trip.service';

export const BusTripController = {
  ...crudController(BusTripService, 'Bus trip'),
  seats: catchAsync(async (req, res) => sendResponse(res, { message: 'Seat map retrieved', data: await BusTripService.seats(String(req.params.id)) })),
};
