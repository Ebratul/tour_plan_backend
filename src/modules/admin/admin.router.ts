import { Router } from 'express';
import { auth, role } from '../../middlewares/auth';
import { validateRequest } from '../../middlewares/validateRequest';
import { AdminController } from './admin.controller';
import { AdminValidation } from './admin.validation';

const router = Router();
router.use(auth(), role('ADMIN'));
router.get('/dashboard', AdminController.dashboard);
router.get('/audit-logs', validateRequest(AdminValidation.auditLogs), AdminController.auditLogs);

export const AdminRouter = router;
