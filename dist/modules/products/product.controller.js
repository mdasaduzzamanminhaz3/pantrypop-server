import { ProductService } from './product.service.js';
const MAX_IMAGES = 5;
const getSingleParam = (value) => {
    if (Array.isArray(value)) {
        return value[0] ?? '';
    }
    return value ?? '';
};
const normalizeImagesPayload = (body) => {
    const rawImages = Array.isArray(body.images)
        ? body.images
            .map((u) => (typeof u === 'string' ? u.trim() : ''))
            .filter(Boolean)
            .slice(0, MAX_IMAGES)
        : [];
    const mainImage = typeof body.image === 'string' && body.image.trim()
        ? body.image.trim()
        : rawImages[0] || '';
    const images = rawImages.length > 0 ? rawImages : mainImage ? [mainImage] : [];
    return {
        ...body,
        ...(mainImage ? { image: mainImage } : {}),
        images,
    };
};
const createProduct = async (req, res, next) => {
    try {
        const user = req.user;
        if (!user) {
            res.status(401).json({
                success: false,
                message: 'Unauthorized',
            });
            return;
        }
        const payload = normalizeImagesPayload({
            ...req.body,
            createdBy: user.id,
        });
        const product = await ProductService.createProduct(payload);
        res.status(201).json({
            success: true,
            message: 'Product created successfully',
            data: product,
        });
    }
    catch (error) {
        next(error);
    }
};
const getAllProducts = async (req, res, next) => {
    try {
        const result = await ProductService.getAllProducts(req.query);
        res.status(200).json({
            success: true,
            message: 'Products retrieved successfully',
            meta: result.meta,
            data: result.products,
        });
    }
    catch (error) {
        next(error);
    }
};
const getProductById = async (req, res, next) => {
    try {
        const id = getSingleParam(req.params.id);
        const product = await ProductService.getProductById(id);
        if (!product) {
            res.status(404).json({
                success: false,
                message: 'Product not found',
            });
            return;
        }
        res.status(200).json({
            success: true,
            message: 'Product retrieved successfully',
            data: product,
        });
    }
    catch (error) {
        next(error);
    }
};
const updateProduct = async (req, res, next) => {
    try {
        const user = req.user;
        if (!user) {
            res.status(401).json({
                success: false,
                message: 'Unauthorized',
            });
            return;
        }
        const id = getSingleParam(req.params.id);
        const hasImageFields = Object.prototype.hasOwnProperty.call(req.body, 'image') ||
            Object.prototype.hasOwnProperty.call(req.body, 'images');
        const updatePayload = hasImageFields
            ? normalizeImagesPayload(req.body)
            : req.body;
        const result = await ProductService.updateProduct(id, updatePayload, user);
        if (result === 'FORBIDDEN') {
            res.status(403).json({
                success: false,
                message: 'Forbidden: You can only update products from your own store',
            });
            return;
        }
        if (!result) {
            res.status(404).json({
                success: false,
                message: 'Product not found',
            });
            return;
        }
        res.status(200).json({
            success: true,
            message: 'Product updated successfully',
            data: result,
        });
    }
    catch (error) {
        next(error);
    }
};
const deleteProduct = async (req, res, next) => {
    try {
        const user = req.user;
        if (!user) {
            res.status(401).json({
                success: false,
                message: 'Unauthorized',
            });
            return;
        }
        const id = getSingleParam(req.params.id);
        const result = await ProductService.deleteProduct(id, user);
        if (result === 'FORBIDDEN') {
            res.status(403).json({
                success: false,
                message: 'Forbidden: You can only delete products from your own store',
            });
            return;
        }
        if (!result) {
            res.status(404).json({
                success: false,
                message: 'Product not found',
            });
            return;
        }
        res.status(200).json({
            success: true,
            message: 'Product deleted successfully',
            data: result,
        });
    }
    catch (error) {
        next(error);
    }
};
export const ProductController = {
    createProduct,
    getAllProducts,
    getProductById,
    updateProduct,
    deleteProduct,
};
