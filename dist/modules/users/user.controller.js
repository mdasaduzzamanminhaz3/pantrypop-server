import { UserService } from './user.service.js';
const getMyProfile = async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }
        const profile = await UserService.getMyProfile(userId);
        if (!profile) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }
        return res.status(200).json({
            success: true,
            message: 'Profile retrieved successfully',
            data: profile,
        });
    }
    catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message || 'Failed to retrieve profile',
        });
    }
};
const updateMyProfile = async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }
        const { name, image, photoURL, phone, address, city, storeName } = req.body;
        const updated = await UserService.updateMyProfile(userId, {
            name,
            image: image ?? photoURL, // frontend image ba photoURL jeitai pathak kaj korbe
            phone,
            address,
            city,
            storeName,
        });
        return res.status(200).json({
            success: true,
            message: 'Profile updated successfully',
            data: updated,
        });
    }
    catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message || 'Failed to update profile',
        });
    }
};
const getAllStoreManagers = async (_req, res) => {
    try {
        const managers = await UserService.getAllStoreManagers();
        return res.status(200).json({
            success: true,
            message: 'Store managers retrieved successfully',
            data: managers,
        });
    }
    catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message || 'Failed to retrieve store managers',
        });
    }
};
const toggleManagerStatus = async (req, res) => {
    try {
        const rawId = req.params.id;
        const id = Array.isArray(rawId) ? rawId[0] : rawId;
        const { isActive } = req.body;
        if (!id) {
            return res.status(400).json({
                success: false,
                message: 'Manager ID is required',
            });
        }
        if (typeof isActive !== 'boolean') {
            return res.status(400).json({
                success: false,
                message: 'isActive must be a boolean',
            });
        }
        const updated = await UserService.toggleManagerStatus(id, isActive);
        return res.status(200).json({
            success: true,
            message: `Store manager ${isActive ? 'activated' : 'deactivated'} successfully`,
            data: updated,
        });
    }
    catch (error) {
        if (error.message === 'MANAGER_NOT_FOUND') {
            return res.status(404).json({
                success: false,
                message: 'Store manager not found',
            });
        }
        return res.status(500).json({
            success: false,
            message: error.message || 'Failed to update manager status',
        });
    }
};
export const UserController = {
    getMyProfile,
    updateMyProfile,
    getAllStoreManagers,
    toggleManagerStatus,
};
