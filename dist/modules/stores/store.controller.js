import { Product } from '../products/product.model.js';
export const StoreController = {
    async getMyStoreProducts(req, res, next) {
        try {
            const userId = req.user.id;
            const userRole = req.user.role;
            const filter = userRole === 'admin'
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
        }
        catch (err) {
            return next(err);
        }
    },
};
