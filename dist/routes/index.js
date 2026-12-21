import { Router } from 'express';
import { ProductRouters } from '../modules/products/product.route.js';
import { CartRouters } from '../modules/cart/cart.route.js';
import { OrderRouters } from '../modules/orders/order.route.js';
import { userRoutes } from '../modules/users/user.route.js';
import { dashboardRoutes } from '../modules/dashboard/dashboard.route.js';
import { paymentRouter } from '../modules/payments/payment.routes.js';
import { StoreRouters } from '../modules/stores/store.routes.js';
import { chatRouter } from '../modules/chat/chat.routes.js';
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
    {
        path: '/orders',
        route: OrderRouters,
    },
    {
        path: '/users',
        route: userRoutes,
    },
    {
        path: '/dashboard',
        route: dashboardRoutes,
    },
    {
        path: '/payments',
        route: paymentRouter,
    },
    {
        path: '/stores',
        route: StoreRouters,
    },
    {
        path: '/chats',
        route: chatRouter,
    }
];
moduleRoutes.forEach((route) => {
    console.log('Mounting route:', route.path);
    router.use(route.path, route.route);
});
export default router;
