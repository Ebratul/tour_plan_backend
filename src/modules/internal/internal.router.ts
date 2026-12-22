import { Router } from 'express';
import { internalAuth } from '../../middlewares/auth';
import { validateRequest } from '../../middlewares/validateRequest';
import { InternalController } from './internal.controller';
import { InternalValidation } from './internal.validation';

const router = Router();
router.use(internalAuth);
router.get('/ai-config', InternalController.aiConfig);
router.get('/knowledge', InternalController.knowledge);
router.post('/logs', validateRequest(InternalValidation.external), InternalController.log);

export const InternalRouter = router;
