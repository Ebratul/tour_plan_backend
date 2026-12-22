import { crudController } from '../../utils/crudController';
import { DishService } from './dish.service';

export const DishController = crudController(DishService, 'Dish', 'Dishes');
