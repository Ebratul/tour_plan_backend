import { Router } from 'express';
import { auth, role } from '../../middlewares/auth';
import { validateRequest } from '../../middlewares/validateRequest';
import { mountCrud } from '../../utils/crudRoutes';
import { MenuItemController } from './menu-item.controller';
import { MenuItemValidation } from './menu-item.validation';

const router = Router();
router.patch('/:id/today', auth(), role('RESTAURANT_OWNER'), validateRequest(MenuItemValidation.today), MenuItemController.setToday);
mountCrud(router, MenuItemController, MenuItemValidation, { writeRoles: ['RESTAURANT_OWNER'] });

export const MenuItemRouter = router;
