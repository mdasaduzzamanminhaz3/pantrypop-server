import { Request, Response, NextFunction } from 'express';
import { Product } from '../products/product.model.js'; // tomar actual path match koro

export const StoreController = {
  // Manager shudhu nijer toiri kora / assigned store-er products pabe
  async getMyStoreProducts(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.id;
      const userRole = req.user!.role;

      // Admin hole shob product, manager hole shudhu tar nijer product
      const filter =
        userRole === 'admin'
          ? {}
          : {
              $or: [
                { createdBy: userId },
                { managerId: userId },
                { userId: userId },
              ],
            };

      const products = await Product.find(filter).sort({ createdAt: -1 });

      return res.status(200).json({
        success: true,
        message: 'My store products fetched successfully',
        data: products,
      });
    } catch (err) {
      next(err);
    }
  },
};