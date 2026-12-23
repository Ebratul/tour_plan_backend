import { catchAsync } from '../../utils/catchAsync';
import { sendResponse } from '../../utils/sendResponse';
import { DistanceService } from './distance.service';

export const DistanceController = {
  places: catchAsync(async (_req, res) => sendResponse(res, { message: 'Places retrieved', data: await DistanceService.places() })),
  measure: catchAsync(async (req, res) =>
    sendResponse(res, { message: 'Distance calculated', data: await DistanceService.measure(String(req.query.from), String(req.query.to)) }),
  ),
};
