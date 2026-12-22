import { Router } from 'express';
import { auth, role } from '../../middlewares/auth';
import { validateRequest } from '../../middlewares/validateRequest';
import { NotificationController } from './notification.controller';
import { NotificationValidation } from './notification.validation';

const router = Router();
router.get('/my', auth(), validateRequest(NotificationValidation.list), NotificationController.listMy);
router.patch('/read-all', auth(), NotificationController.markAllRead);
router.patch('/:id/read', auth(), validateRequest(NotificationValidation.id), NotificationController.markRead);
// admin
router.get('/', auth(), role('ADMIN'), validateRequest(NotificationValidation.list), NotificationController.list);
router.post('/', auth(), role('ADMIN'), validateRequest(NotificationValidation.broadcast), NotificationController.broadcast);
router.delete('/:id', auth(), role('ADMIN'), NotificationController.remove);

export const NotificationRouter = router;
