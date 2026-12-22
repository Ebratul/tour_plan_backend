import { crudController } from '../../utils/crudController';
import { BusOperatorService } from './bus-operator.service';

export const BusOperatorController = crudController(BusOperatorService, 'Bus operator');
