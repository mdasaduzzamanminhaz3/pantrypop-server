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

export const dashboardRoutes = router;
