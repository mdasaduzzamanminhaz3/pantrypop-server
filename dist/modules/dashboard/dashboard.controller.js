import { DashboardService } from './dashboard.service.js';
const getAdminOverview = async (_req, res) => {
    try {
        const data = await DashboardService.getAdminOverview();
        return res.status(200).json({
            success: true,
            message: 'Admin overview retrieved successfully',
            data,
        });
    }
    catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message || 'Failed to retrieve admin overview',
        });
    }
};
const getAdminTransactions = async (req, res) => {
    try {
        const { paymentStatus, search, page, limit } = req.query;
        const result = await DashboardService.getAdminTransactions({
            paymentStatus: typeof paymentStatus === 'string' ? paymentStatus : undefined,
            search: typeof search === 'string' ? search : undefined,
            page: typeof page === 'string' ? Number(page) : 1,
            limit: typeof limit === 'string' ? Number(limit) : 10,
        });
        res.status(200).json({
            success: true,
            data: result.transactions,
            pagination: result.pagination,
            summary: result.summary,
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error?.message || 'Failed to fetch transactions',
        });
    }
};
// const getAdminTransactions = async (req: Request, res: Response) => {
//   try {
//     const rawStatus = req.query.paymentStatus;
//     const paymentStatus = typeof rawStatus === 'string' ? rawStatus : undefined;
//     const data = await DashboardService.getAdminTransactions(paymentStatus);
//     return res.status(200).json({
//       success: true,
//       message: 'Transactions retrieved successfully',
//       data,
//     });
//   } catch (error: any) {
//     return res.status(500).json({
//       success: false,
//       message: error.message || 'Failed to retrieve transactions',
//     });
//   }
// };
const getManagerOverview = async (req, res) => {
    try {
        const managerId = req.user?.id;
        if (!managerId) {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }
        const data = await DashboardService.getManagerOverview(managerId);
        return res.status(200).json({
            success: true,
            message: 'Store manager overview retrieved successfully',
            data,
        });
    }
    catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message || 'Failed to retrieve manager overview',
        });
    }
};
const getCustomerOverview = async (req, res) => {
    try {
        const customerId = req.user?.id;
        if (!customerId) {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }
        const data = await DashboardService.getCustomerOverview(customerId);
        return res.status(200).json({
            success: true,
            message: 'Customer overview retrieved successfully',
            data,
        });
    }
    catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message || 'Failed to retrieve customer overview',
        });
    }
};
export const DashboardController = {
    getAdminOverview,
    getAdminTransactions,
    getManagerOverview,
    getCustomerOverview
};
