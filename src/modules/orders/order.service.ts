import crypto from 'crypto';
import { Types } from 'mongoose';
import { Cart } from '../cart/cart.model.js';
import { Product } from '../products/product.model.js';
import {
  IDeliveryAddress,
  Order,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from './order.model.js';

interface AuthUser {
  id: string;
  role: 'customer' | 'store_manager' | 'admin';
}

interface CheckoutPayload {
  deliveryAddress: IDeliveryAddress;
  paymentMethod?: PaymentMethod;
  discount?: number;
}

const DELIVERY_CHARGE = 60;

const createOrderFromCart = async (
  userId: string,
  payload: CheckoutPayload
) => {
  const cart = await Cart.findOne({ userId }).populate('items.product');
  if (!cart || cart.items.length === 0) {
    throw new Error('CART_EMPTY');
  }

  let subtotal = 0;
  const orderItems = [];

  for (const cartItem of cart.items) {
    const product = cartItem.product as any;
    if (!product) {
      throw new Error('PRODUCT_NOT_FOUND');
    }
    if (cartItem.quantity > product.stock) {
      throw new Error(`OUT_OF_STOCK:${product.name}`);
    }

    const unitPrice =
      product.discountPrice && product.discountPrice > 0
        ? product.discountPrice
        : product.price;
    const lineTotal = unitPrice * cartItem.quantity;
    subtotal += lineTotal;

    orderItems.push({
      product: product._id,
      name: product.name,
      image: product.image,
      unitPrice,
      quantity: cartItem.quantity,
      lineTotal,
      storeOwnerId: String(product.createdBy),
    });
  }

  const discount = Math.max(Number(payload.discount) || 0, 0);
  const deliveryCharge = subtotal >= 1000 ? 0 : DELIVERY_CHARGE;
  const totalAmount = Math.max(subtotal + deliveryCharge - discount, 0);
  const transactionId = `PP-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;

  const order = await Order.create({
    userId,
    items: orderItems,
    deliveryAddress: payload.deliveryAddress,
    subtotal,
    deliveryCharge,
    discount,
    totalAmount,
    paymentMethod: payload.paymentMethod || 'cod',
    paymentStatus: 'pending',
    orderStatus: 'pending',
    transactionId,
  });

  await Promise.all(
    orderItems.map((item) =>
      Product.findByIdAndUpdate(item.product, {
        $inc: { stock: -item.quantity },
      })
    )
  );

  cart.items = [];
  await cart.save();

  return order;
};

const getMyOrders = async (userId: string) => {
  return Order.find({ userId }).sort({ createdAt: -1 });
};

const getAllOrders = async (user: AuthUser) => {
  if (user.role === 'admin') {
    return Order.find().sort({ createdAt: -1 });
  }
  return Order.find({ 'items.storeOwnerId': user.id }).sort({ createdAt: -1 });
};

const getOrderById = async (orderId: string, user: AuthUser) => {
  if (!Types.ObjectId.isValid(orderId)) {
    throw new Error('INVALID_ORDER_ID');
  }

  const order = await Order.findById(orderId);
  if (!order) {
    throw new Error('ORDER_NOT_FOUND');
  }

  const isOwner = order.userId === user.id;
  const isStoreManagerOfOrder = order.items.some(
    (item) => item.storeOwnerId === user.id
  );

  if (user.role !== 'admin' && !isOwner && !isStoreManagerOfOrder) {
    throw new Error('FORBIDDEN');
  }

  return order;
};

const updateOrderStatus = async (
  orderId: string,
  orderStatus: OrderStatus,
  user: AuthUser
) => {
  if (!Types.ObjectId.isValid(orderId)) {
    throw new Error('INVALID_ORDER_ID');
  }

  const order = await Order.findById(orderId);
  if (!order) {
    throw new Error('ORDER_NOT_FOUND');
  }

  const isStoreManagerOfOrder = order.items.some(
    (item) => item.storeOwnerId === user.id
  );
  if (user.role !== 'admin' && !isStoreManagerOfOrder) {
    throw new Error('FORBIDDEN');
  }

  order.orderStatus = orderStatus;
  if (orderStatus === 'delivered' && order.paymentMethod === 'cod') {
    order.paymentStatus = 'paid';
  }
  await order.save();

  return order;
};

const mockPaymentUpdate = async (
  orderId: string,
  paymentStatus: PaymentStatus,
  user: AuthUser
) => {
  if (!Types.ObjectId.isValid(orderId)) {
    throw new Error('INVALID_ORDER_ID');
  }

  const order = await Order.findById(orderId);
  if (!order) {
    throw new Error('ORDER_NOT_FOUND');
  }

  if (user.role !== 'admin' && order.userId !== user.id) {
    throw new Error('FORBIDDEN');
  }

  order.paymentStatus = paymentStatus;
  if (paymentStatus === 'paid') {
    order.orderStatus = 'confirmed';
  } else if (paymentStatus === 'cancelled') {
    order.orderStatus = 'cancelled';
  }

  await order.save();
  return order;
};

export const OrderService = {
  createOrderFromCart,
  getMyOrders,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
  mockPaymentUpdate,
};
