import Stripe from 'stripe';
import { Order } from '../orders/order.model.js';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2026-12-16.endive',
});

export const PaymentService = {
  async createPaymentIntent(userId: string, orderId: string) {
    if (!process.env.STRIPE_SECRET_KEY) {
      throw new Error('STRIPE_SECRET_KEY_MISSING');
    }

    const order = await Order.findById(orderId);
    if (!order) throw new Error('ORDER_NOT_FOUND');

    if (String(order.userId) !== String(userId)) {
      throw new Error('FORBIDDEN');
    }

    if (order.orderStatus === 'cancelled') {
      throw new Error('ORDER_CANCELLED');
    }

    if (order.paymentStatus === 'paid') {
      throw new Error('ALREADY_PAID');
    }

    const orderDoc = order as typeof order & { stripePaymentIntentId?: string };

    if (orderDoc.stripePaymentIntentId) {
      const existing = await stripe.paymentIntents.retrieve(
        orderDoc.stripePaymentIntentId
      );
      if (existing.client_secret) {
        return {
          clientSecret: existing.client_secret,
          paymentIntentId: existing.id,
          orderId: order._id,
        };
      }
    }

    const currency = (process.env.STRIPE_CURRENCY || 'usd').toLowerCase();
    const amountInMinorUnit = Math.round(Number(order.totalAmount) * 100);

    const intent = await stripe.paymentIntents.create(
      {
        amount: amountInMinorUnit,
        currency,
        automatic_payment_methods: { enabled: true },
        metadata: {
          orderId: String(order._id),
          userId: String(userId),
        },
      },
      {
        idempotencyKey: `order_pi_${order._id}`,
      }
    );

    order.paymentMethod = 'stripe';
    orderDoc.stripePaymentIntentId = intent.id;
    await order.save();

    return {
      clientSecret: intent.client_secret,
      paymentIntentId: intent.id,
      orderId: order._id,
    };
  },

  async handleWebhook(rawBody: Buffer, signature: string) {
    const event = stripe.webhooks.constructEvent(
      rawBody,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );

    if (event.type === 'payment_intent.succeeded') {
      const intent = event.data.object as Stripe.PaymentIntent;
      const orderId = intent.metadata?.orderId;

      if (orderId) {
        const order = await Order.findById(orderId);
        if (order && order.orderStatus !== 'cancelled') {
          order.paymentStatus = 'paid';
          if (order.orderStatus === 'pending') {
            order.orderStatus = 'processing';
          }
          (
            order as typeof order & { stripePaymentIntentId?: string }
          ).stripePaymentIntentId = intent.id;
          await order.save();
        }
      }
    }

    if (event.type === 'payment_intent.payment_failed') {
      const intent = event.data.object as Stripe.PaymentIntent;
      const orderId = intent.metadata?.orderId;
      if (orderId) {
        await Order.findOneAndUpdate(
          { _id: orderId, paymentStatus: { $ne: 'paid' } },
          { paymentStatus: 'failed' }
        );
      }
    }

    return { received: true, type: event.type };
  },

  async confirmPayment(
    userId: string,
    orderId: string,
    paymentIntentId: string
  ) {
    const order = await Order.findById(orderId);
    if (!order) throw new Error('ORDER_NOT_FOUND');
    if (String(order.userId) !== String(userId)) throw new Error('FORBIDDEN');

    const intent = await stripe.paymentIntents.retrieve(paymentIntentId);
    if (intent.status !== 'succeeded') {
      throw new Error('PAYMENT_NOT_SUCCEEDED');
    }

    order.paymentStatus = 'paid';
    if (order.orderStatus === 'pending') {
      order.orderStatus = 'processing';
    }
    (
      order as typeof order & { stripePaymentIntentId?: string }
    ).stripePaymentIntentId = intent.id;
    await order.save();

    return order;
  },
};