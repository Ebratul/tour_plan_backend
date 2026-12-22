import { crudController } from '../../utils/crudController';
import { DistrictService } from './district.service';

export const DistrictController = crudController(DistrictService, 'District');
