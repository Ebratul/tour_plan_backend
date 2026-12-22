import { crudController } from '../../utils/crudController';
import { HotelService } from './hotel.service';

export const HotelController = crudController(HotelService, 'Hotel');
