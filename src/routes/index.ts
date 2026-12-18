import { Router } from 'express';
import { ProductRouters } from '../modules/products/product.route.js';
import { CartRouters } from '../modules/cart/cart.route.js';
const router = Router();

const moduleRoutes = [
  {
    path: '/products',
    route: ProductRouters,
  },
  {
    path: '/cart',
    route: CartRouters,
  },
];

moduleRoutes.forEach((route) => {
  console.log('Mounting route:', route.path);
  router.use(route.path, route.route);
});

export default router;
