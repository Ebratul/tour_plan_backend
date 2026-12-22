import { catchAsync } from '../../utils/catchAsync';
import { crudController } from '../../utils/crudController';
import { sendResponse } from '../../utils/sendResponse';
import { ShopOrderService } from './shop-order.service';

export const ShopOrderController = {
  ...crudController(ShopOrderService, 'Shop order'),
  create: catchAsync(async (req, res) => sendResponse(res, { statusCode: 201, message: 'Order placed', data: await ShopOrderService.create(req.body, req.user!) })),
  listMy: catchAsync(async (req, res) => {
    const { data, meta } = await ShopOrderService.listMy(req.query, req.user!);
    sendResponse(res, { message: 'Orders retrieved', data, meta });
  }),
  updateStatus: catchAsync(async (req, res) => sendResponse(res, { message: 'Order updated', data: await ShopOrderService.updateStatus(String(req.params.id), req.body.status, req.user!) })),
  cancel: catchAsync(async (req, res) => sendResponse(res, { message: 'Order cancelled', data: await ShopOrderService.cancel(String(req.params.id), req.user!) })),
};
