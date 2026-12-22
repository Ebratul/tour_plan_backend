import { crudController } from '../../utils/crudController';
import { RestaurantService } from './restaurant.service';

export const RestaurantController = crudController(RestaurantService, 'Restaurant');
