import express from 'express';
import { ProductController } from './product.controller.js';

const router = express.Router();

router.post('/create', ProductController.createProduct);
router.get('/', ProductController.getAllProducts);
router.get('/details/:id', ProductController.getProductById);
router.patch('/update/:id', ProductController.updateProduct);
router.delete('/delete/:id', ProductController.deleteProduct);


export const ProductRouters = router;
