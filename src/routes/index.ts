import { Router } from 'express';
import { ProductRouters } from '../modules/products/product.route.js';

const router = Router();

const moduleRoutes = [
  {
    path: '/products',
    route: ProductRouters,
  },
];

moduleRoutes.forEach((route) => {
  console.log('Mounting route:', route.path);
  router.use(route.path, route.route);
});

export default router;
