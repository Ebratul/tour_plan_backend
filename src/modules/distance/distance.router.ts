import { Router } from 'express';
import { validateRequest } from '../../middlewares/validateRequest';
import { DistanceController } from './distance.controller';
import { DistanceValidation } from './distance.validation';

/** Public, read-only: the distance tool stores nothing, so it has no admin CRUD. */
const router = Router();
router.get('/places', DistanceController.places);
router.get('/', validateRequest(DistanceValidation.measure), DistanceController.measure);

export const DistanceRouter = router;
