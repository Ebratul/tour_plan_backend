import { crudController } from '../../utils/crudController';
import { ShopService } from './shop.service';

export const ShopController = crudController(ShopService, 'Shop');
