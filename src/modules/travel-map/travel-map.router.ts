import { Router } from 'express';
import { auth, role } from '../../middlewares/auth';
import { validateRequest } from '../../middlewares/validateRequest';
import { TravelMapController } from './travel-map.controller';
import { TravelMapValidation } from './travel-map.validation';

const router = Router();
router.get('/my', auth(), TravelMapController.my);
router.put('/marks/:district', auth(), validateRequest(TravelMapValidation.mark), TravelMapController.mark);
router.delete('/marks/:district', auth(), validateRequest(TravelMapValidation.unmark), TravelMapController.unmark);
// admin
router.get('/', auth(), role('ADMIN'), validateRequest(TravelMapValidation.list), TravelMapController.list);
router.delete('/:id', auth(), role('ADMIN'), TravelMapController.remove);

export const TravelMapRouter = router;
