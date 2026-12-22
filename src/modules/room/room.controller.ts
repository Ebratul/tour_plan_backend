import { catchAsync } from '../../utils/catchAsync';
import { crudController } from '../../utils/crudController';
import { sendResponse } from '../../utils/sendResponse';
import { RoomService } from './room.service';

export const RoomController = {
  ...crudController(RoomService, 'Room'),
  availability: catchAsync(async (req, res) => {
    const data = await RoomService.availability(String(req.params.id), String(req.query.checkIn), String(req.query.checkOut));
    sendResponse(res, { message: 'Availability retrieved', data });
  }),
};
