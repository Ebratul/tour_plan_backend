import { Router } from 'express';
import { auth } from '../../middlewares/auth';
import { authLimiter } from '../../middlewares/rateLimit';
import { validateRequest } from '../../middlewares/validateRequest';
import { AuthController } from './auth.controller';
import { AuthValidation } from './auth.validation';

const router = Router();
router.post('/register', authLimiter, validateRequest(AuthValidation.register), AuthController.register);
router.post('/login', authLimiter, validateRequest(AuthValidation.login), AuthController.login);
router.post('/refresh', authLimiter, AuthController.refresh);
router.post('/logout', AuthController.logout);
router.get('/me', auth(), AuthController.me);
router.patch('/change-password', auth(), validateRequest(AuthValidation.changePassword), AuthController.changePassword);

export const AuthRouter = router;
