import { Router } from 'express';
import { UserController } from './user.controller.js';
import { requireAuth } from '../../middlewares/auth.js';

const router = Router();

// Profile (all logged-in roles)
router.get('/me', requireAuth(), UserController.getMyProfile);
router.patch('/me', requireAuth(), UserController.updateMyProfile);

// Store manager management (admin only)
router.get(
  '/store-managers',
  requireAuth('admin'),
  UserController.getAllStoreManagers
);
router.patch(
  '/:id/status',
  requireAuth('admin'),
  UserController.toggleManagerStatus
);

export const userRoutes = router;
