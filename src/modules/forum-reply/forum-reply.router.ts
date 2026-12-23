import { Router } from 'express';
import { auth } from '../../middlewares/auth';
import { validateRequest } from '../../middlewares/validateRequest';
import { ForumReplyController } from './forum-reply.controller';
import { ForumReplyValidation } from './forum-reply.validation';

const router = Router();
router.get('/', auth({ optional: true }), validateRequest(ForumReplyValidation.list), ForumReplyController.list);
router.get('/:id', auth({ optional: true }), validateRequest(ForumReplyValidation.get), ForumReplyController.getOne);
router.post('/', auth(), validateRequest(ForumReplyValidation.create), ForumReplyController.create);
router.patch('/:id', auth(), validateRequest(ForumReplyValidation.update), ForumReplyController.update);
router.delete('/:id', auth(), validateRequest(ForumReplyValidation.get), ForumReplyController.remove);

export const ForumReplyRouter = router;
