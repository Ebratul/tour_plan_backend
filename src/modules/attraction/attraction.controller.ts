import { crudController } from '../../utils/crudController';
import { AttractionService } from './attraction.service';

export const AttractionController = crudController(AttractionService, 'Attraction');
