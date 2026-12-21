import { Request, Response, NextFunction } from 'express';
import { PaymentService } from './payment.service.js';

export const PaymentController = {
  async createIntent(req: Request, res: Response, next: NextFunction) {
    try {
      const { orderId } = req.body;
      if (!orderId) {
        return res
          .status(400)
          .json({ success: false, message: 'orderId is required' });
      }

      const data = await PaymentService.createPaymentIntent(
        req.user!.id,
        orderId
      );
      return res.status(200).json({
        success: true,
        message: 'Payment intent created',
        data,
      });
    } catch (err) {
      return next(err);
    }
  },

  async webhook(req: Request, res: Response) {
    const signature = req.headers['stripe-signature'];
    if (!signature || typeof signature !== 'string') {
      return res.status(400).send('Missing stripe-signature header');
    }

    try {
      const result = await PaymentService.handleWebhook(
        req.body as Buffer,
        signature
      );
      return res.status(200).json(result);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Webhook error';
      return res.status(400).send(`Webhook Error: ${msg}`);
    }
  },

  async confirm(req: Request, res: Response, next: NextFunction) {
    try {
      const { orderId, paymentIntentId } = req.body;
      if (!orderId || !paymentIntentId) {
        return res.status(400).json({
          success: false,
          message: 'orderId and paymentIntentId are required',
        });
      }

      const order = await PaymentService.confirmPayment(
        req.user!.id,
        orderId,
        paymentIntentId
      );
      return res.status(200).json({
        success: true,
        message: 'Payment confirmed',
        data: order,
      });
    } catch (err) {
      return next(err);
    }
  },
};