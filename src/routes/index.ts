import { Router } from 'express';
import { UserRouters } from '../modules/auth/users.route.js';
import { ProductRouters } from '../modules/products/product.route.js';

const router = Router();

const moduleRoutes = [
  {
    path: '/users',
    route: UserRouters,
  },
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
