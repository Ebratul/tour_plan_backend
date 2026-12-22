import { crudController } from '../../utils/crudController';
import { BusService } from './bus.service';

export const BusController = crudController(BusService, 'Bus', 'Buses');
