import { catchAsync } from '../../utils/catchAsync';
import { crudController } from '../../utils/crudController';
import { sendResponse } from '../../utils/sendResponse';
import { FoodOrderService } from './food-order.service';

export const FoodOrderController = {
  ...crudController(FoodOrderService, 'Food order'),
  create: catchAsync(async (req, res) => sendResponse(res, { statusCode: 201, message: 'Order placed', data: await FoodOrderService.create(req.body, req.user!) })),
  listMy: catchAsync(async (req, res) => {
    const { data, meta } = await FoodOrderService.listMy(req.query, req.user!);
    sendResponse(res, { message: 'Orders retrieved', data, meta });
  }),
  updateStatus: catchAsync(async (req, res) => sendResponse(res, { message: 'Order updated', data: await FoodOrderService.updateStatus(String(req.params.id), req.body.status, req.user!) })),
  cancel: catchAsync(async (req, res) => sendResponse(res, { message: 'Order cancelled', data: await FoodOrderService.cancel(String(req.params.id), req.user!) })),
};
