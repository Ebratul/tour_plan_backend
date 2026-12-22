import { Router } from 'express';
import { mountCrud } from '../../utils/crudRoutes';
import { DistrictController } from './district.controller';
import { DistrictValidation } from './district.validation';

const router = Router();
mountCrud(router, DistrictController, DistrictValidation, { writeRoles: ['ADMIN'] });

export const DistrictRouter = router;
