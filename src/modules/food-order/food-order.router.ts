import { Router } from 'express';
import { auth, role } from '../../middlewares/auth';
import { validateRequest } from '../../middlewares/validateRequest';
import { FoodOrderController } from './food-order.controller';
import { FoodOrderValidation } from './food-order.validation';

const router = Router();
router.post('/', auth(), validateRequest(FoodOrderValidation.create), FoodOrderController.create);
router.get('/my', auth(), validateRequest(FoodOrderValidation.list), FoodOrderController.listMy);
// vendors: scope=mine (default), admin: scope=admin
router.get('/', auth(), role('RESTAURANT_OWNER', 'HOME_COOK'), validateRequest(FoodOrderValidation.list), FoodOrderController.list);
router.get('/:id', auth(), FoodOrderController.getOne);
router.patch('/:id/status', auth(), role('RESTAURANT_OWNER', 'HOME_COOK'), validateRequest(FoodOrderValidation.status), FoodOrderController.updateStatus);
router.patch('/:id/cancel', auth(), FoodOrderController.cancel);
router.delete('/:id', auth(), role('ADMIN'), FoodOrderController.remove);

export const FoodOrderRouter = router;
