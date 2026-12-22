import { Schema, model, Types } from 'mongoose';

export type PaymentMethod = 'cod' | 'sslcommerz' | 'stripe';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'cancelled';
export type OrderStatus =
  | 'pending'
  | 'processing'
  | 'ready_for_delivery'
  | 'out_for_delivery'
  // Legacy values kept so older orders still validate
  | 'confirmed'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export interface IOrderItem {
  product: Types.ObjectId;
  name: string;
  image?: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  storeOwnerId: string;
}

export interface IDeliveryAddress {
  fullName: string;
  phone: string;
  address: string;
  city: string;
  postalCode?: string;
}

export interface IOrder {
  userId: string;
  items: IOrderItem[];
  deliveryAddress: IDeliveryAddress;
  subtotal: number;
  deliveryCharge: number;
  discount: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  transactionId: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const orderItemSchema = new Schema<IOrderItem>(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true },
    image: { type: String },
    unitPrice: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true, min: 0 },
    storeOwnerId: { type: String, required: true },
  },
  { _id: false }
);

const deliveryAddressSchema = new Schema<IDeliveryAddress>(
  {
    fullName: { type: String, required: true },
    phone: { type: String, required: true },
    address: { type: String, required: true },
    city: { type: String, required: true },
    postalCode: { type: String },
  },
  { _id: false }
);

const orderSchema = new Schema<IOrder>(
  {
    userId: { type: String, required: true, index: true },
    items: { type: [orderItemSchema], required: true },
    deliveryAddress: { type: deliveryAddressSchema, required: true },
    subtotal: { type: Number, required: true, min: 0 },
    deliveryCharge: { type: Number, default: 60, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    paymentMethod: {
      type: String,
      enum: ['cod', 'sslcommerz', 'stripe'],
      default: 'cod',
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'cancelled'],
      default: 'pending',
    },
    orderStatus: {
      type: String,
      enum: [
        'pending',
        'processing',
        'ready_for_delivery',
        'out_for_delivery',
        'delivered',
        'cancelled',
        // Legacy values kept so older orders still validate
        'confirmed',
        'shipped',
      ],
      default: 'pending',
    },
    transactionId: { type: String, required: true, unique: true },
  },
  { timestamps: true }
);

export const Order = model<IOrder>('Order', orderSchema);
