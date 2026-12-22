import { Router } from 'express';
import { auth, role } from '../../middlewares/auth';
import { validateRequest } from '../../middlewares/validateRequest';
import { ReviewController } from './review.controller';
import { ReviewValidation } from './review.validation';

const router = Router();
router.get('/', auth({ optional: true }), validateRequest(ReviewValidation.list), ReviewController.list);
router.get('/eligibility', auth({ optional: true }), validateRequest(ReviewValidation.eligibility), ReviewController.eligibility);
router.get('/:id', auth({ optional: true }), ReviewController.getOne);
router.post('/', auth(), validateRequest(ReviewValidation.create), ReviewController.create);
router.patch('/:id', auth(), validateRequest(ReviewValidation.update), ReviewController.update);
router.delete('/:id', auth(), ReviewController.remove);
router.patch('/:id/status', auth(), role('ADMIN'), validateRequest(ReviewValidation.status), ReviewController.setStatus);

export const ReviewRouter = router;
