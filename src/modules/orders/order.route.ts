import { Router } from 'express';
import { requireAuth } from '../../middlewares/auth.js';
import { OrderController } from './order.controller.js';

const router = Router();

router.post(
  '/checkout',
  requireAuth('customer', 'store_manager', 'admin'),
  OrderController.checkout
);

router.get(
  '/my-orders',
  requireAuth('customer', 'store_manager', 'admin'),
  OrderController.getMyOrders
);

router.get(
  '/',
  requireAuth('store_manager', 'admin'),
  OrderController.getAllOrders
);

router.get(
  '/:id',
  requireAuth('customer', 'store_manager', 'admin'),
  OrderController.getOrderById
);

router.patch(
  '/:id/status',
  requireAuth('store_manager', 'admin'),
  OrderController.updateOrderStatus
);

// Mock payment endpoint
router.patch(
  '/:id/mock-payment',
  requireAuth('customer', 'admin'),
  OrderController.mockPayment
);
router.patch(
  '/:id/cancel',
  requireAuth('customer', 'store_manager', 'admin'),
  OrderController.cancelOrder
);

export const OrderRouters = router;
export default router;
