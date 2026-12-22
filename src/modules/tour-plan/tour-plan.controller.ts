import { catchAsync } from '../../utils/catchAsync';
import { crudController } from '../../utils/crudController';
import { sendResponse } from '../../utils/sendResponse';
import { TourPlanService } from './tour-plan.service';

export const TourPlanController = {
  ...crudController(TourPlanService, 'Tour plan'),
  suggest: catchAsync(async (req, res) => sendResponse(res, { message: 'Plan suggested', data: await TourPlanService.suggest(req.body) })),
  create: catchAsync(async (req, res) => sendResponse(res, { statusCode: 201, message: 'Plan saved', data: await TourPlanService.create(req.body, req.user!) })),
  listMy: catchAsync(async (req, res) => {
    const { data, meta } = await TourPlanService.listMy(req.query, req.user!);
    sendResponse(res, { message: 'Tour plans retrieved', data, meta });
  }),
  complete: catchAsync(async (req, res) => sendResponse(res, { message: 'Trip completed', data: await TourPlanService.complete(String(req.params.id), req.user!) })),
  cancel: catchAsync(async (req, res) => sendResponse(res, { message: 'Plan cancelled', data: await TourPlanService.cancel(String(req.params.id), req.user!) })),
};
