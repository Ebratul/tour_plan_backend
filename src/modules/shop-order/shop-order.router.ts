import { Router } from 'express';
import { auth, role } from '../../middlewares/auth';
import { validateRequest } from '../../middlewares/validateRequest';
import { ShopOrderController } from './shop-order.controller';
import { ShopOrderValidation } from './shop-order.validation';

const router = Router();
router.post('/', auth(), validateRequest(ShopOrderValidation.create), ShopOrderController.create);
router.get('/my', auth(), validateRequest(ShopOrderValidation.list), ShopOrderController.listMy);
// shop owners: scope=mine (default), admin: scope=admin
router.get('/', auth(), role('SHOP_OWNER'), validateRequest(ShopOrderValidation.list), ShopOrderController.list);
router.get('/:id', auth(), ShopOrderController.getOne);
router.patch('/:id/status', auth(), role('SHOP_OWNER'), validateRequest(ShopOrderValidation.status), ShopOrderController.updateStatus);
router.patch('/:id/cancel', auth(), ShopOrderController.cancel);
router.delete('/:id', auth(), role('ADMIN'), ShopOrderController.remove);

export const ShopOrderRouter = router;
