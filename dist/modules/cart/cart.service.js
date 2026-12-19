import { Types } from 'mongoose';
import { Cart } from './cart.model.js';
import { Product } from '../products/product.model.js';
const formatCartResponse = (cart) => {
    if (!cart) {
        return {
            items: [],
            totalItems: 0,
            subtotal: 0,
        };
    }
    let totalItems = 0;
    let subtotal = 0;
    const items = cart.items
        .filter((item) => item.product) // ডিলিট হয়ে যাওয়া প্রোডাক্ট বাদ
        .map((item) => {
        const unitPrice = item.product.discountPrice && item.product.discountPrice > 0
            ? item.product.discountPrice
            : item.product.price;
        const lineTotal = unitPrice * item.quantity;
        totalItems += item.quantity;
        subtotal += lineTotal;
        return {
            product: item.product,
            quantity: item.quantity,
            unitPrice,
            lineTotal,
        };
    });
    return {
        _id: cart._id,
        userId: cart.userId,
        items,
        totalItems,
        subtotal,
    };
};
const getMyCart = async (userId) => {
    const cart = await Cart.findOne({ userId }).populate('items.product');
    return formatCartResponse(cart);
};
const addToCart = async (userId, productId, quantity = 1) => {
    if (!Types.ObjectId.isValid(productId)) {
        throw new Error('INVALID_PRODUCT_ID');
    }
    if (quantity < 1) {
        throw new Error('INVALID_QUANTITY');
    }
    const product = await Product.findById(productId);
    if (!product) {
        throw new Error('PRODUCT_NOT_FOUND');
    }
    let cart = await Cart.findOne({ userId });
    if (!cart) {
        if (quantity > product.stock) {
            throw new Error('OUT_OF_STOCK');
        }
        cart = await Cart.create({
            userId,
            items: [{ product: product._id, quantity }],
        });
    }
    else {
        const existingItem = cart.items.find((item) => String(item.product) === productId);
        const newQty = existingItem ? existingItem.quantity + quantity : quantity;
        if (newQty > product.stock) {
            throw new Error('OUT_OF_STOCK');
        }
        if (existingItem) {
            existingItem.quantity = newQty;
        }
        else {
            cart.items.push({ product: product._id, quantity });
        }
        await cart.save();
    }
    const populatedCart = await Cart.findOne({ userId }).populate('items.product');
    return formatCartResponse(populatedCart);
};
const updateCartItem = async (userId, productId, quantity) => {
    if (!Types.ObjectId.isValid(productId)) {
        throw new Error('INVALID_PRODUCT_ID');
    }
    if (quantity < 1) {
        throw new Error('INVALID_QUANTITY');
    }
    const product = await Product.findById(productId);
    if (!product) {
        throw new Error('PRODUCT_NOT_FOUND');
    }
    if (quantity > product.stock) {
        throw new Error('OUT_OF_STOCK');
    }
    const cart = await Cart.findOne({ userId });
    if (!cart) {
        throw new Error('CART_NOT_FOUND');
    }
    const item = cart.items.find((i) => String(i.product) === productId);
    if (!item) {
        throw new Error('ITEM_NOT_FOUND');
    }
    item.quantity = quantity;
    await cart.save();
    const populatedCart = await Cart.findOne({ userId }).populate('items.product');
    return formatCartResponse(populatedCart);
};
const removeCartItem = async (userId, productId) => {
    const cart = await Cart.findOne({ userId });
    if (!cart) {
        throw new Error('CART_NOT_FOUND');
    }
    cart.items = cart.items.filter((i) => String(i.product) !== productId);
    await cart.save();
    const populatedCart = await Cart.findOne({ userId }).populate('items.product');
    return formatCartResponse(populatedCart);
};
const clearCart = async (userId) => {
    await Cart.findOneAndUpdate({ userId }, { $set: { items: [] } });
    return formatCartResponse(null);
};
export const CartService = {
    getMyCart,
    addToCart,
    updateCartItem,
    removeCartItem,
    clearCart,
};
