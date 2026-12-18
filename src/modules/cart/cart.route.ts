import { Router } from 'express';
import { requireAuth } from '../../middlewares/auth.js';
import { CartController } from './cart.controller.js';

const router = Router();

router.use(requireAuth('customer', 'store_manager', 'admin'));

router.get('/', CartController.getMyCart);
router.post('/items', CartController.addToCart);
router.patch('/items/:productId', CartController.updateCartItem);
router.delete('/items/:productId', CartController.removeCartItem);
router.delete('/clear', CartController.clearCart);

export const CartRouters = router;
export default router;
