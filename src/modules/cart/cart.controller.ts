import { Request, Response, NextFunction } from 'express';
import { CartService } from './cart.service.js';

const getSingleParam = (value: string | string[] | undefined): string => {
  if (Array.isArray(value)) return value[0] ?? '';
  return value ?? '';
};

const handleKnownError = (error: unknown, res: Response): boolean => {
  if (!(error instanceof Error)) return false;

  const map: Record<string, { status: number; message: string }> = {
    INVALID_PRODUCT_ID: { status: 400, message: 'Invalid product ID' },
    INVALID_QUANTITY: { status: 400, message: 'Quantity must be at least 1' },
    PRODUCT_NOT_FOUND: { status: 404, message: 'Product not found' },
    CART_NOT_FOUND: { status: 404, message: 'Cart not found' },
    ITEM_NOT_FOUND: { status: 404, message: 'Item not found in cart' },
    OUT_OF_STOCK: { status: 400, message: 'Requested quantity exceeds available stock' },
  };

  const matched = map[error.message];
  if (!matched) return false;

  res.status(matched.status).json({
    success: false,
    message: matched.message,
  });
  return true;
};

const getMyCart = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const cart = await CartService.getMyCart(req.user!.id);
    res.status(200).json({
      success: true,
      message: 'Cart retrieved successfully',
      data: cart,
    });
  } catch (error) {
    next(error);
  }
};

const addToCart = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { productId, quantity = 1 } = req.body;
    const cart = await CartService.addToCart(
      req.user!.id,
      productId,
      Number(quantity)
    );
    res.status(200).json({
      success: true,
      message: 'Item added to cart',
      data: cart,
    });
  } catch (error) {
    if (handleKnownError(error, res)) return;
    next(error);
  }
};

const updateCartItem = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const productId = getSingleParam(req.params.productId);
    const { quantity } = req.body;
    const cart = await CartService.updateCartItem(
      req.user!.id,
      productId,
      Number(quantity)
    );
    res.status(200).json({
      success: true,
      message: 'Cart item updated',
      data: cart,
    });
  } catch (error) {
    if (handleKnownError(error, res)) return;
    next(error);
  }
};

const removeCartItem = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const productId = getSingleParam(req.params.productId);
    const cart = await CartService.removeCartItem(req.user!.id, productId);
    res.status(200).json({
      success: true,
      message: 'Item removed from cart',
      data: cart,
    });
  } catch (error) {
    if (handleKnownError(error, res)) return;
    next(error);
  }
};

const clearCart = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const cart = await CartService.clearCart(req.user!.id);
    res.status(200).json({
      success: true,
      message: 'Cart cleared',
      data: cart,
    });
  } catch (error) {
    next(error);
  }
};

export const CartController = {
  getMyCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
};
