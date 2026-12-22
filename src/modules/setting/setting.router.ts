import { Router } from 'express';
import { auth, role } from '../../middlewares/auth';
import { validateRequest } from '../../middlewares/validateRequest';
import { SettingController } from './setting.controller';
import { SettingValidation } from './setting.validation';

const router = Router();
router.get('/public', SettingController.publicValues);
router.get('/', auth(), role('ADMIN'), SettingController.list);
router.patch('/', auth(), role('ADMIN'), validateRequest(SettingValidation.update), SettingController.update);

export const SettingRouter = router;
