import { Router } from 'express';
import { auth, role } from '../../middlewares/auth';
import { validateRequest } from '../../middlewares/validateRequest';
import { statusBody } from '../../utils/validation';
import { TOUR_PLAN_STATUSES } from './tour-plan.constant';
import { TourPlanController } from './tour-plan.controller';
import { TourPlanValidation } from './tour-plan.validation';

const router = Router();
// anyone can try the planner; saving needs an account
router.post('/suggest', auth({ optional: true }), validateRequest(TourPlanValidation.suggest), TourPlanController.suggest);
router.post('/', auth(), validateRequest(TourPlanValidation.create), TourPlanController.create);
router.get('/my', auth(), validateRequest(TourPlanValidation.list), TourPlanController.listMy);
router.get('/', auth(), role('ADMIN'), validateRequest(TourPlanValidation.list), TourPlanController.list);
router.get('/:id', auth(), TourPlanController.getOne);
router.patch('/:id', auth(), validateRequest(TourPlanValidation.update), TourPlanController.update);
router.patch('/:id/complete', auth(), TourPlanController.complete);
router.patch('/:id/cancel', auth(), TourPlanController.cancel);
router.patch('/:id/status', auth(), role('ADMIN'), validateRequest(statusBody(TOUR_PLAN_STATUSES)), TourPlanController.setStatus);
router.delete('/:id', auth(), TourPlanController.remove);

export const TourPlanRouter = router;
