import { catchAsync } from '../../utils/catchAsync';
import { crudController } from '../../utils/crudController';
import { sendResponse } from '../../utils/sendResponse';
import { PaymentService } from './payment.service';

const key = (h: string | undefined) => h?.slice(0, 100) || undefined;

export const PaymentController = {
  ...crudController(PaymentService, 'Payment'),
  gateways: catchAsync(async (_req, res) => sendResponse(res, { message: 'Payment methods', data: PaymentService.gateways() })),
  checkout: catchAsync(async (req, res) => {
    const result = await PaymentService.checkout(req.body, req.user!, key(req.header('Idempotency-Key')));
    sendResponse(res, { statusCode: result.replayed ? 200 : 201, message: result.redirectUrl ? 'Continue at the gateway' : 'Payment complete', data: { payment: result.payment, redirectUrl: result.redirectUrl ?? null } });
  }),
  pay: catchAsync(async (req, res) => {
    const { payment, replayed } = await PaymentService.pay(req.body, req.user!, key(req.header('Idempotency-Key')));
    sendResponse(res, { statusCode: replayed ? 200 : 201, message: 'Payment complete', data: payment });
  }),
  // gateway returns: always redirect the browser to the web app, never show JSON
  sslSuccess: catchAsync(async (req, res) => res.redirect(303, (await PaymentService.sslcommerzSuccess(req.body.tran_id, req.body.val_id)).url)),
  sslFail: catchAsync(async (req, res) => res.redirect(303, await PaymentService.sslcommerzClosed(req.body.tran_id, 'FAILED'))),
  sslCancel: catchAsync(async (req, res) => res.redirect(303, await PaymentService.sslcommerzClosed(req.body.tran_id, 'CANCELLED'))),
  sslIpn: catchAsync(async (req, res) => {
    const { payment } = await PaymentService.sslcommerzSuccess(req.body.tran_id, req.body.val_id);
    res.status(200).json({ success: true, status: payment?.status ?? 'UNKNOWN' });
  }),
  bkashCallback: catchAsync(async (req, res) => {
    const q = req.query as { paymentID?: string; paymentId?: string; status?: string };
    res.redirect(303, await PaymentService.bkashCallback(q.paymentID ?? q.paymentId, q.status));
  }),
  listMy: catchAsync(async (req, res) => {
    const { data, meta } = await PaymentService.listMy(req.query, req.user!);
    sendResponse(res, { message: 'Payments retrieved', data, meta });
  }),
  refund: catchAsync(async (req, res) => sendResponse(res, { message: 'Payment refunded', data: await PaymentService.refund(String(req.params.id), req.user!) })),
};
