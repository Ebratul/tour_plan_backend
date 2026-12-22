import { crudController } from '../../utils/crudController';
import { ProductService } from './product.service';

export const ProductController = crudController(ProductService, 'Product');
