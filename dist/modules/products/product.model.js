import mongoose, { Schema } from 'mongoose';
const productSchema = new Schema({
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    unit: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    discountPrice: { type: Number, default: null, min: 0 },
    stock: { type: Number, required: true, min: 0, default: 0 },
    image: { type: String, required: true },
    images: { type: [String], default: [] },
    storeName: { type: String, required: true, trim: true },
    storeId: { type: Schema.Types.ObjectId, ref: 'Store', default: null },
    createdBy: { type: String, required: true, index: true },
    isFeatured: { type: Boolean, default: false },
}, { timestamps: true });
productSchema.index({ name: 'text', category: 'text', storeName: 'text' });
export const Product = mongoose.model('Product', productSchema);
