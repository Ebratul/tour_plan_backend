import { Router } from 'express';
import { mountCrud } from '../../utils/crudRoutes';
import { ProductController } from './product.controller';
import { ProductValidation } from './product.validation';

const router = Router();
mountCrud(router, ProductController, ProductValidation, { writeRoles: ['SHOP_OWNER'] });

export const ProductRouter = router;
