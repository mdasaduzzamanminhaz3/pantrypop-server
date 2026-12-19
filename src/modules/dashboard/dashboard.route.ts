import { Router } from 'express';
import { DashboardController } from './dashboard.controller.js';
import { requireAuth } from '../../middlewares/auth.js';

const router = Router();

router.get(
  '/admin/overview',
  requireAuth('admin'),
  DashboardController.getAdminOverview
);

router.get(
  '/admin/transactions',
  requireAuth('admin'),
  DashboardController.getAdminTransactions
);
router.get(
  '/manager/overview',
  requireAuth('store_manager'),
  DashboardController.getManagerOverview
);

router.get(
  '/customer/overview',
  requireAuth('customer'),
  DashboardController.getCustomerOverview
);

export const dashboardRoutes = router;
