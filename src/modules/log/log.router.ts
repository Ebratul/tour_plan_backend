import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { auth, role } from '../../middlewares/auth';
import { validateRequest } from '../../middlewares/validateRequest';
import { LogController } from './log.controller';
import { LogValidation } from './log.validation';

const router = Router();
const clientLimiter = rateLimit({ windowMs: 60_000, limit: 30 });

router.post('/client', clientLimiter, auth({ optional: true }), validateRequest(LogValidation.external), LogController.client);
router.get('/', auth(), role('ADMIN'), validateRequest(LogValidation.list), LogController.list);
router.get('/stats', auth(), role('ADMIN'), LogController.stats);
router.get('/:id', auth(), role('ADMIN'), LogController.getOne);
router.delete('/', auth(), role('ADMIN'), validateRequest(LogValidation.clear), LogController.clear);
router.delete('/:id', auth(), role('ADMIN'), LogController.remove);

export const LogRouter = router;
