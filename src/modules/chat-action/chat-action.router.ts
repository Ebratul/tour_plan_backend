import { Router } from 'express';
import { auth, internalAuth, role } from '../../middlewares/auth';
import { validateRequest } from '../../middlewares/validateRequest';
import { ChatActionController } from './chat-action.controller';
import { ChatActionValidation } from './chat-action.validation';

const router = Router();
// assistant only (internal key): propose a booking for the signed-in traveller
router.post('/propose', internalAuth, validateRequest(ChatActionValidation.propose), ChatActionController.propose);
// admin
router.get('/', auth(), role('ADMIN'), validateRequest(ChatActionValidation.list), ChatActionController.list);
router.patch('/:id/status', auth(), role('ADMIN'), validateRequest(ChatActionValidation.status), ChatActionController.status);
router.delete('/:id', auth(), role('ADMIN'), validateRequest(ChatActionValidation.byId), ChatActionController.remove);
// traveller
router.get('/:id', auth(), validateRequest(ChatActionValidation.byId), ChatActionController.getOne);
router.patch('/:id/confirm', auth(), validateRequest(ChatActionValidation.byId), ChatActionController.confirm);
router.patch('/:id/cancel', auth(), validateRequest(ChatActionValidation.byId), ChatActionController.cancel);

export const ChatActionRouter = router;
