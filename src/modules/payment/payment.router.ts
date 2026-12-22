import { Router } from 'express';
import { auth, role } from '../../middlewares/auth';
import { validateRequest } from '../../middlewares/validateRequest';
import { PaymentController } from './payment.controller';
import { PaymentValidation } from './payment.validation';

const router = Router();
router.post('/', auth(), validateRequest(PaymentValidation.create), PaymentController.pay);
router.get('/my', auth(), validateRequest(PaymentValidation.list), PaymentController.listMy);
// admin
router.get('/', auth(), role('ADMIN'), validateRequest(PaymentValidation.list), PaymentController.list);
router.get('/:id', auth(), PaymentController.getOne);
router.patch('/:id/status', auth(), role('ADMIN'), validateRequest(PaymentValidation.status), PaymentController.refund);
router.delete('/:id', auth(), role('ADMIN'), PaymentController.remove);

export const PaymentRouter = router;
