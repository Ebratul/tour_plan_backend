import { Router } from 'express';
import { auth, role } from '../../middlewares/auth';
import { chatLimiter } from '../../middlewares/rateLimit';
import { validateRequest } from '../../middlewares/validateRequest';
import { ChatbotController } from './chatbot.controller';
import { ChatbotValidation } from './chatbot.validation';

const router = Router();
router.post('/message', chatLimiter, auth({ optional: true }), validateRequest(ChatbotValidation.message), ChatbotController.message);
router.post('/reindex', auth(), role('ADMIN'), ChatbotController.reindex);
router.get('/status', auth(), role('ADMIN'), ChatbotController.status);

export const ChatbotRouter = router;
