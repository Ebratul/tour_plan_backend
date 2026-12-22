import { catchAsync } from '../../utils/catchAsync';
import { sendResponse } from '../../utils/sendResponse';
import { TravelMapService } from './travel-map.service';

export const TravelMapController = {
  my: catchAsync(async (req, res) => sendResponse(res, { message: 'Travel map retrieved', data: await TravelMapService.my(req.user!) })),
  mark: catchAsync(async (req, res) => sendResponse(res, { message: 'Map updated', data: await TravelMapService.mark(String(req.params.district), req.body.status, req.user!) })),
  unmark: catchAsync(async (req, res) => sendResponse(res, { message: 'Mark removed', data: await TravelMapService.unmark(String(req.params.district), req.user!) })),
  list: catchAsync(async (req, res) => {
    const { data, meta } = await TravelMapService.list(req.query);
    sendResponse(res, { message: 'Travel marks retrieved', data, meta });
  }),
  remove: catchAsync(async (req, res) => sendResponse(res, { message: 'Mark deleted', data: await TravelMapService.remove(String(req.params.id)) })),
};
