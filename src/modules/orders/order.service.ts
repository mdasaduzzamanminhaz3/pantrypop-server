import mongoose, { Types } from 'mongoose';
import crypto from 'crypto';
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

const attachUserDetails = async (orders: any[]) => {
  if (!orders.length || !mongoose.connection.db) return orders;

  const userIds = new Set<string>();
  orders.forEach((order) => {
    if (order.userId) userIds.add(String(order.userId));
    order.items?.forEach((item: any) => {
      if (item.storeOwnerId && item.storeOwnerId !== 'undefined') {
        userIds.add(String(item.storeOwnerId));
      }
    });
  });

  if (userIds.size === 0) return orders;

  const idList = Array.from(userIds);
  const objectIds = idList
    .filter((id) => Types.ObjectId.isValid(id))
    .map((id) => new Types.ObjectId(id));

  const users = await mongoose.connection.db
    .collection('users')
    .find({
      $or: [
        { id: { $in: idList } },
        ...(objectIds.length ? [{ _id: { $in: objectIds } }] : []),
      ],
    })
    .project({ name: 1, email: 1, role: 1, id: 1 })
    .toArray();

  const userMap = new Map<
    string,
    { id: string; name: string; email: string; role?: string }
  >();
  users.forEach((u: any) => {
    const keyById = u.id ? String(u.id) : null;
    const keyByOid = u._id ? String(u._id) : null;
    const normalized = {
      id: keyById ?? keyByOid ?? '',
      name: u.name,
      email: u.email,
      role: u.role,
    };
    if (keyById) userMap.set(keyById, normalized);
    if (keyByOid) userMap.set(keyByOid, normalized);
  });

  return orders.map((order) => {
    const plain =
      typeof order.toObject === 'function' ? order.toObject() : order;
    return {
      ...plain,
      customer: userMap.get(String(plain.userId)) || null,
      items: plain.items.map((item: any) => ({
        ...item,
        storeOwner: item.storeOwnerId
          ? userMap.get(String(item.storeOwnerId)) || null
          : null,
      })),
    };
  });
};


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

    const rawOwnerId = product.createdBy ?? product.storeId ?? null;
    const storeOwnerId = rawOwnerId ? String(rawOwnerId) : '';

    orderItems.push({
      product: product._id,
      name: product.name,
      image: product.image,
      unitPrice,
      quantity: cartItem.quantity,
      lineTotal,
      storeOwnerId,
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
  const orders = await Order.find({ userId }).sort({ createdAt: -1 });
  return attachUserDetails(orders);
};

const getAllOrders = async (user: AuthUser) => {
  const query =
    user.role === 'admin' ? {} : { 'items.storeOwnerId': user.id };
  const orders = await Order.find(query).sort({ createdAt: -1 });
  return attachUserDetails(orders);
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

  const [enriched] = await attachUserDetails([order]);
  return enriched;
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
    order.orderStatus = 'processing';
  } else if (paymentStatus === 'cancelled') {
    order.orderStatus = 'cancelled';
  }

  await order.save();
  return order;
};

const cancelOrder = async (orderId: string, user: AuthUser) => {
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

  if (order.orderStatus === 'cancelled') {
    throw new Error('ALREADY_CANCELLED');
  }

  if (order.orderStatus === 'delivered') {
    throw new Error('ORDER_NOT_CANCELLABLE');
  }

  order.orderStatus = 'cancelled';
  if (order.paymentStatus === 'pending') {
    order.paymentStatus = 'cancelled';
  }

  await order.save();

  await Promise.all(
    order.items.map((item) =>
      Product.findByIdAndUpdate(item.product, {
        $inc: { stock: item.quantity },
      })
    )
  );

  const [enriched] = await attachUserDetails([order]);
  return enriched;
};


export const OrderService = {
  createOrderFromCart,
  getMyOrders,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
  mockPaymentUpdate,
  cancelOrder
};
