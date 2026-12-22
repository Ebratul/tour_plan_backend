import { catchAsync } from '../../utils/catchAsync';
import { crudController } from '../../utils/crudController';
import { sendResponse } from '../../utils/sendResponse';
import { PaymentService } from './payment.service';

export const PaymentController = {
  ...crudController(PaymentService, 'Payment'),
  pay: catchAsync(async (req, res) => {
    const key = req.header('Idempotency-Key')?.slice(0, 100) || undefined;
    const { payment, replayed } = await PaymentService.pay(req.body, req.user!, key);
    sendResponse(res, { statusCode: replayed ? 200 : 201, message: 'Payment complete', data: payment });
  }),
  listMy: catchAsync(async (req, res) => {
    const { data, meta } = await PaymentService.listMy(req.query, req.user!);
    sendResponse(res, { message: 'Payments retrieved', data, meta });
  }),
  refund: catchAsync(async (req, res) => sendResponse(res, { message: 'Payment refunded', data: await PaymentService.refund(String(req.params.id), req.user!) })),
};
