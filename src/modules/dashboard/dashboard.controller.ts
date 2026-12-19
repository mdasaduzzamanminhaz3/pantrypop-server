import { Request, Response } from 'express';
import { DashboardService } from './dashboard.service.js';

const getAdminOverview = async (_req: Request, res: Response) => {
  try {
    const data = await DashboardService.getAdminOverview();
    return res.status(200).json({
      success: true,
      message: 'Admin overview retrieved successfully',
      data,
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to retrieve admin overview',
    });
  }
};

const getAdminTransactions = async (req: Request, res: Response) => {
  try {
    const rawStatus = req.query.paymentStatus;
    const paymentStatus = typeof rawStatus === 'string' ? rawStatus : undefined;

    const data = await DashboardService.getAdminTransactions(paymentStatus);
    return res.status(200).json({
      success: true,
      message: 'Transactions retrieved successfully',
      data,
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to retrieve transactions',
    });
  }
};

export const DashboardController = {
  getAdminOverview,
  getAdminTransactions,
};
