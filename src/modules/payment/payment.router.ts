import { Router } from 'express';
import { auth, role } from '../../middlewares/auth';
import { validateRequest } from '../../middlewares/validateRequest';
import { PaymentController } from './payment.controller';
import { PaymentValidation } from './payment.validation';

const router = Router();
router.get('/gateways', PaymentController.gateways);
router.post('/checkout', auth(), validateRequest(PaymentValidation.checkout), PaymentController.checkout);
router.post('/', auth(), validateRequest(PaymentValidation.create), PaymentController.pay);
router.get('/my', auth(), validateRequest(PaymentValidation.list), PaymentController.listMy);
// gateway returns (no login: the gateway's browser redirect or server call; every claim is re-checked)
router.post('/sslcommerz/success', validateRequest(PaymentValidation.sslcommerz), PaymentController.sslSuccess);
router.post('/sslcommerz/fail', validateRequest(PaymentValidation.sslcommerz), PaymentController.sslFail);
router.post('/sslcommerz/cancel', validateRequest(PaymentValidation.sslcommerz), PaymentController.sslCancel);
router.post('/sslcommerz/ipn', validateRequest(PaymentValidation.sslcommerz), PaymentController.sslIpn);
router.get('/bkash/callback', validateRequest(PaymentValidation.bkash), PaymentController.bkashCallback);
// admin
router.get('/', auth(), role('ADMIN'), validateRequest(PaymentValidation.list), PaymentController.list);
router.get('/:id', auth(), PaymentController.getOne);
router.patch('/:id/status', auth(), role('ADMIN'), validateRequest(PaymentValidation.status), PaymentController.refund);
router.delete('/:id', auth(), role('ADMIN'), PaymentController.remove);

export const PaymentRouter = router;
