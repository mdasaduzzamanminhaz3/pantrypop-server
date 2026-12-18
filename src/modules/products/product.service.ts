
import { SortOrder,QueryFilter } from 'mongoose';
import { IProduct, Product } from './product.model.js';

interface ProductQueryParams {
  search?: string;
  category?: string;
  storeName?: string;
  minPrice?: string;
  maxPrice?: string;
  inStock?: string;
  isFeatured?: string;
  specialOffer?: string;
  sortBy?: string;
  page?: string;
  limit?: string;
}

const createProduct = async (payload: Partial<IProduct>) => {
  return await Product.create(payload);
};

const getAllProducts = async (query: ProductQueryParams) => {
  const filter: QueryFilter<IProduct> = {};

  if (query.search) {
    filter.$or = [
      { name: { $regex: query.search, $options: 'i' } },
      { category: { $regex: query.search, $options: 'i' } },
      { storeName: { $regex: query.search, $options: 'i' } },
    ];
  }

  if (query.category && query.category !== 'all') {
    filter.category = { $regex: `^${query.category}$`, $options: 'i' };
  }

  if (query.storeName) {
    filter.storeName = { $regex: query.storeName, $options: 'i' };
  }

  if (query.minPrice || query.maxPrice) {
    filter.price = {};
    if (query.minPrice) filter.price.$gte = Number(query.minPrice);
    if (query.maxPrice) filter.price.$lte = Number(query.maxPrice);
  }

  if (query.inStock === 'true') {
    filter.stock = { $gt: 0 };
  }

  if (query.isFeatured === 'true') {
    filter.isFeatured = true;
  }

  if (query.specialOffer === 'true') {
    filter.discountPrice = { $gt: 0 };
  }

  // Sorting
  let sort: Record<string, SortOrder> = { createdAt: -1 };
  if (query.sortBy === 'price_asc') sort = { price: 1 };
  if (query.sortBy === 'price_desc') sort = { price: -1 };
  if (query.sortBy === 'newest') sort = { createdAt: -1 };
  if (query.sortBy === 'name_asc') sort = { name: 1 };

  // Pagination
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.max(1, Math.min(50, Number(query.limit) || 12));
  const skip = (page - 1) * limit;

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
      totalPages: Math.ceil(total / limit),
    },
  };
};

const getProductById = async (id: string) => {
  return await Product.findById(id);
};

const updateProduct = async (id: string, payload: Partial<IProduct>) => {
  return await Product.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  });
};

const deleteProduct = async (id: string) => {
  return await Product.findByIdAndDelete(id);
};

export const ProductService = {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
};
