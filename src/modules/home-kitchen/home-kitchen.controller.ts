import { crudController } from '../../utils/crudController';
import { HomeKitchenService } from './home-kitchen.service';

export const HomeKitchenController = crudController(HomeKitchenService, 'Home kitchen');
