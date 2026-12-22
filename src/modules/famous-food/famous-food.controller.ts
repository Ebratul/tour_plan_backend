import { crudController } from '../../utils/crudController';
import { FamousFoodService } from './famous-food.service';

export const FamousFoodController = crudController(FamousFoodService, 'Famous food', 'Famous foods');
