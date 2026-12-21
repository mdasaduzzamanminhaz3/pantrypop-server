import { Product } from './product.model.js';
const normalizeImages = (images, fallbackImage) => {
    const cleaned = Array.isArray(images)
        ? images.map((u) => (typeof u === 'string' ? u.trim() : '')).filter(Boolean)
        : [];
    if (cleaned.length > 0)
        return cleaned;
    if (typeof fallbackImage === 'string' && fallbackImage.trim()) {
        return [fallbackImage.trim()];
    }
    return [];
};
const createProduct = async (payload) => {
    const normalizedImages = normalizeImages(payload.images, payload.image);
    const coverImage = typeof payload.image === 'string' && payload.image.trim()
        ? payload.image.trim()
        : normalizedImages[0];
    return await Product.create({
        ...payload,
        ...(coverImage ? { image: coverImage } : {}),
        images: normalizedImages,
    });
};
const getAllProducts = async (query) => {
    const page = Math.max(Number(query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(query.limit) || 10, 1), 50);
    const skip = (page - 1) * limit;
    const filter = {};
    if (typeof query.search === 'string' && query.search.trim()) {
        const regex = new RegExp(query.search.trim(), 'i');
        filter.$or = [
            { name: regex },
            { description: regex },
            { storeName: regex },
        ];
    }
    if (typeof query.category === 'string' && query.category.trim()) {
        filter.category = {
            $regex: `^${query.category.trim()}$`,
            $options: 'i',
        };
    }
    if (typeof query.storeName === 'string' && query.storeName.trim()) {
        filter.storeName = {
            $regex: `^${query.storeName.trim()}$`,
            $options: 'i',
        };
    }
    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
        const priceFilter = {};
        if (query.minPrice !== undefined && !Number.isNaN(Number(query.minPrice))) {
            priceFilter.$gte = Number(query.minPrice);
        }
        if (query.maxPrice !== undefined && !Number.isNaN(Number(query.maxPrice))) {
            priceFilter.$lte = Number(query.maxPrice);
        }
        if (Object.keys(priceFilter).length > 0) {
            filter.price = priceFilter;
        }
    }
    const sortMap = {
        price: { price: 1 },
        '-price': { price: -1 },
        price_asc: { price: 1 },
        price_desc: { price: -1 },
        newest: { createdAt: -1 },
    };
    const sortKey = typeof query.sort === 'string' ? query.sort : query.sortBy;
    const sort = sortKey && sortMap[sortKey] ? sortMap[sortKey] : { createdAt: -1 };
    const [products, total] = await Promise.all([
        Product.find(filter).sort(sort).skip(skip).limit(limit),
        Product.countDocuments(filter),
    ]);
    return {
        products,
        meta: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit) || 1,
        },
    };
};
const getProductById = async (id) => {
    return await Product.findById(id);
};
const updateProduct = async (id, payload, user) => {
    const existing = await Product.findById(id);
    if (!existing)
        return null;
    if (user.role !== 'admin' && existing.createdBy !== user.id) {
        return 'FORBIDDEN';
    }
    const updatePayload = { ...payload };
    const hasImages = Object.prototype.hasOwnProperty.call(payload, 'images');
    const hasImage = Object.prototype.hasOwnProperty.call(payload, 'image');
    if (hasImages || hasImage) {
        const normalizedImages = normalizeImages(hasImages ? payload.images : existing.images, hasImage ? payload.image : existing.image);
        updatePayload.images = normalizedImages;
        updatePayload.image =
            typeof payload.image === 'string' && payload.image.trim()
                ? payload.image.trim()
                : normalizedImages[0] || existing.image;
    }
    return await Product.findByIdAndUpdate(id, updatePayload, {
        new: true,
        runValidators: true,
    });
};
const deleteProduct = async (id, user) => {
    const existing = await Product.findById(id);
    if (!existing)
        return null;
    if (user.role !== 'admin' && existing.createdBy !== user.id) {
        return 'FORBIDDEN';
    }
    return await Product.findByIdAndDelete(id);
};
export const ProductService = {
    createProduct,
    getAllProducts,
    getProductById,
    updateProduct,
    deleteProduct,
};
