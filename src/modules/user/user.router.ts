import { Router } from 'express';
import { auth, role } from '../../middlewares/auth';
import { validateRequest } from '../../middlewares/validateRequest';
import { UserController } from './user.controller';
import { UserValidation } from './user.validation';

const router = Router();
router.patch('/me', auth(), validateRequest(UserValidation.updateMe), UserController.updateMe);
router.get('/', auth(), role('ADMIN'), validateRequest(UserValidation.list), UserController.list);
router.get('/:id', auth(), role('ADMIN'), UserController.getOne);
router.post('/', auth(), role('ADMIN'), validateRequest(UserValidation.create), UserController.create);
router.patch('/:id', auth(), role('ADMIN'), validateRequest(UserValidation.update), UserController.update);
router.patch('/:id/status', auth(), role('ADMIN'), validateRequest(UserValidation.status), UserController.setStatus);
router.delete('/:id', auth(), role('ADMIN'), UserController.remove);

export const UserRouter = router;
