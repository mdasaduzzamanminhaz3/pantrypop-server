import mongoose, { Types } from 'mongoose';
import { Product } from '../products/product.model.js';
const getUsersCollection = () => {
    if (!mongoose.connection.db) {
        throw new Error('DB_NOT_CONNECTED');
    }
    return mongoose.connection.db.collection('users');
};
const getMyProfile = async (userId) => {
    const usersCol = getUsersCollection();
    const query = Types.ObjectId.isValid(userId)
        ? { $or: [{ id: userId }, { _id: new Types.ObjectId(userId) }] }
        : { id: userId };
    const user = await usersCol.findOne(query, {
        projection: {
            name: 1,
            email: 1,
            image: 1,
            role: 1,
            phone: 1,
            address: 1,
            city: 1,
            storeName: 1,
            isActive: 1,
            createdAt: 1,
        },
    });
    if (!user)
        return null;
    // Store Manager-er users collection-e storeName na thakle Product theke fallback
    if (user.role === 'store_manager' && !user.storeName) {
        const product = await Product.findOne({
            $or: [{ createdBy: String(user.id || user._id) }, { storeManagerId: String(user.id || user._id) }],
            storeName: { $exists: true, $ne: '' },
        }).select('storeName');
        if (product?.storeName) {
            user.storeName = product.storeName;
        }
    }
    return user;
};
const updateMyProfile = async (userId, payload) => {
    const usersCol = getUsersCollection();
    const updateData = { updatedAt: new Date() };
    if (payload.name?.trim())
        updateData.name = payload.name.trim();
    if (payload.image !== undefined)
        updateData.image = payload.image;
    if (payload.phone !== undefined)
        updateData.phone = payload.phone.trim();
    if (payload.address !== undefined)
        updateData.address = payload.address.trim();
    if (payload.city !== undefined)
        updateData.city = payload.city.trim();
    if (payload.storeName !== undefined)
        updateData.storeName = payload.storeName.trim();
    const query = Types.ObjectId.isValid(userId)
        ? { $or: [{ id: userId }, { _id: new Types.ObjectId(userId) }] }
        : { id: userId };
    await usersCol.updateOne(query, { $set: updateData });
    return getMyProfile(userId);
};
const getAllStoreManagers = async () => {
    const usersCol = getUsersCollection();
    const managers = await usersCol
        .find({ role: 'store_manager' }, {
        projection: {
            name: 1,
            email: 1,
            image: 1,
            role: 1,
            storeName: 1, // users কালেকশনে থাকলে এটা আসবে
            isActive: 1,
            createdAt: 1,
        },
    })
        .sort({ createdAt: -1 })
        .toArray();
    if (managers.length === 0)
        return [];
    const managerIds = managers.map((m) => String(m.id || m._id));
    const productStores = await Product.aggregate([
        {
            $match: {
                $or: [
                    { createdBy: { $in: managerIds } },
                    { storeManagerId: { $in: managerIds } },
                ],
                storeName: { $exists: true, $ne: '' },
            },
        },
        {
            $group: {
                _id: { $ifNull: ['$createdBy', '$storeManagerId'] },
                storeName: { $first: '$storeName' },
            },
        },
    ]);
    const storeMap = new Map();
    productStores.forEach((p) => {
        if (p._id && p.storeName) {
            storeMap.set(String(p._id), p.storeName);
        }
    });
    return managers.map((m) => {
        const key = String(m.id || m._id);
        return {
            ...m,
            storeName: m.storeName || storeMap.get(key) || 'Assigned Store',
        };
    });
};
const toggleManagerStatus = async (managerId, isActive) => {
    const usersCol = getUsersCollection();
    const query = Types.ObjectId.isValid(managerId)
        ? { $or: [{ id: managerId }, { _id: new Types.ObjectId(managerId) }], role: 'store_manager' }
        : { id: managerId, role: 'store_manager' };
    const result = await usersCol.updateOne(query, {
        $set: { isActive, updatedAt: new Date() },
    });
    if (result.matchedCount === 0)
        throw new Error('MANAGER_NOT_FOUND');
    return getMyProfile(managerId);
};
export const UserService = {
    getMyProfile,
    updateMyProfile,
    getAllStoreManagers,
    toggleManagerStatus,
};
