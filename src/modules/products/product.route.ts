import { Router } from 'express';
import { requireAuth } from '../../middlewares/auth.js';
import { ProductController } from './product.controller.js';

const router = Router();

// Public routes
router.get('/', ProductController.getAllProducts);
router.get('/:id', ProductController.getProductById);

// Protected routes (Store Manager & Admin)
router.post('/create',requireAuth('store_manager', 'admin'), ProductController.createProduct);

router.patch('/update/:id',requireAuth('store_manager', 'admin'),ProductController.updateProduct);

router.delete('/delete/:id',requireAuth('store_manager', 'admin'),ProductController.deleteProduct);

export const ProductRouters = router;
export default router;

