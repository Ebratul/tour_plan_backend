import { crudController } from '../../utils/crudController';
import { DestinationService } from './destination.service';

export const DestinationController = crudController(DestinationService, 'Destination');
