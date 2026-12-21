import { Router } from 'express';
import { PaymentController } from './payment.controller.js';
import { requireAuth } from '../../middlewares/auth.js';

export const paymentRouter = Router();

paymentRouter.post(
  '/create-intent',
  requireAuth('customer', 'store_manager', 'admin'),
  PaymentController.createIntent
);
paymentRouter.post('/webhook', PaymentController.webhook);
paymentRouter.post(
  '/confirm',
  requireAuth('customer', 'store_manager', 'admin'),
  PaymentController.confirm
);