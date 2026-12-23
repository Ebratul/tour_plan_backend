import { Router } from 'express';
import { auth, role } from '../../middlewares/auth';
import { validateRequest } from '../../middlewares/validateRequest';
import { ForumTopicController } from './forum-topic.controller';
import { ForumTopicValidation } from './forum-topic.validation';

const router = Router();
router.get('/', auth({ optional: true }), validateRequest(ForumTopicValidation.list), ForumTopicController.list);
router.get('/top', ForumTopicController.top);
router.get('/:id', auth({ optional: true }), validateRequest(ForumTopicValidation.get), ForumTopicController.getOne);
router.post('/', auth(), validateRequest(ForumTopicValidation.create), ForumTopicController.create);
router.patch('/:id', auth(), validateRequest(ForumTopicValidation.update), ForumTopicController.update);
router.delete('/:id', auth(), validateRequest(ForumTopicValidation.get), ForumTopicController.remove);
router.post('/:id/join', auth(), validateRequest(ForumTopicValidation.get), ForumTopicController.join);
router.delete('/:id/join', auth(), validateRequest(ForumTopicValidation.get), ForumTopicController.leave);
router.patch('/:id/status', auth(), role('ADMIN'), validateRequest(ForumTopicValidation.status), ForumTopicController.setStatus);

export const ForumTopicRouter = router;
