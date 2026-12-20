import { Router } from 'express';
import { requireAuth } from '../../middlewares/auth.js';
import { StoreController } from './store.controller.js';

const router = Router();

// GET /api/v1/stores/my-products
router.get(
  '/my-products',
  requireAuth('store_manager', 'admin'),
  StoreController.getMyStoreProducts
);

export const StoreRouters = router;
export default router;