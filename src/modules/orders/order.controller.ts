import { Request, Response, NextFunction } from 'express';
import { OrderService } from './order.service.js';

const getSingleParam = (value: string | string[] | undefined): string => {
  if (Array.isArray(value)) return value[0] ?? '';
  return value ?? '';
};

const handleKnownError = (error: unknown, res: Response): boolean => {
  if (!(error instanceof Error)) return false;

  if (error.message.startsWith('OUT_OF_STOCK:')) {
    res.status(400).json({
      success: false,
      message: `Insufficient stock for ${error.message.replace('OUT_OF_STOCK:', '')}`,
    });
    return true;
  }

  const map: Record<string, { status: number; message: string }> = {
    CART_EMPTY: { status: 400, message: 'Your cart is empty' },
    PRODUCT_NOT_FOUND: { status: 404, message: 'A product in your cart no longer exists' },
    INVALID_ORDER_ID: { status: 400, message: 'Invalid order ID' },
    ORDER_NOT_FOUND: { status: 404, message: 'Order not found' },
    FORBIDDEN: { status: 403, message: 'Forbidden: You do not have access to this order' },
    ALREADY_CANCELLED: { status: 400, message: 'Order is already cancelled' },
    ORDER_NOT_CANCELLABLE: {
      status: 400,
      message: 'Delivered orders cannot be cancelled',
    },
    INVALID_ORDER_STATUS: {
  status: 400,
  message: 'Invalid order status value',
},

  };

  const matched = map[error.message];
  if (!matched) return false;

  res.status(matched.status).json({
    success: false,
    message: matched.message,
  });
  return true;
};

const checkout = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const order = await OrderService.createOrderFromCart(req.user!.id, req.body);
    res.status(201).json({
      success: true,
      message: 'Order placed successfully',
      data: order,
    });
  } catch (error) {
    if (handleKnownError(error, res)) return;
    next(error);
  }
};

const getMyOrders = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const orders = await OrderService.getMyOrders(req.user!.id);
    res.status(200).json({
      success: true,
      message: 'My orders retrieved successfully',
      data: orders,
    });
  } catch (error) {
    next(error);
  }
};

const getAllOrders = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const orders = await OrderService.getAllOrders(req.user!);
    res.status(200).json({
      success: true,
      message: 'Orders retrieved successfully',
      data: orders,
    });
  } catch (error) {
    next(error);
  }
};

const getOrderById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = getSingleParam(req.params.id);
    const order = await OrderService.getOrderById(id, req.user!);
    res.status(200).json({
      success: true,
      message: 'Order retrieved successfully',
      data: order,
    });
  } catch (error) {
    if (handleKnownError(error, res)) return;
    next(error);
  }
};

const updateOrderStatus = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const id = getSingleParam(req.params.id);
    const { orderStatus } = req.body;
    const order = await OrderService.updateOrderStatus(
      id,
      orderStatus,
      req.user!
    );
    res.status(200).json({
      success: true,
      message: 'Order status updated successfully',
      data: order,
    });
  } catch (error) {
    if (handleKnownError(error, res)) return;
    next(error);
  }
};

const mockPayment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = getSingleParam(req.params.id);
    const { paymentStatus } = req.body;
    const order = await OrderService.mockPaymentUpdate(
      id,
      paymentStatus,
      req.user!
    );
    res.status(200).json({
      success: true,
      message: `Mock payment marked as ${paymentStatus}`,
      data: order,
    });
  } catch (error) {
    if (handleKnownError(error, res)) return;
    next(error);
  }
};

const cancelOrder = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = getSingleParam(req.params.id);
    const order = await OrderService.cancelOrder(id, req.user!);
    res.status(200).json({
      success: true,
      message: 'Order cancelled successfully',
      data: order,
    });
  } catch (error) {
    if (handleKnownError(error, res)) return;
    next(error);
  }
};


export const OrderController = {
  checkout,
  getMyOrders,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
  mockPayment,
  cancelOrder,
};
