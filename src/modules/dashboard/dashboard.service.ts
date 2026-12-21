import mongoose, { Types } from 'mongoose';
import { Order } from '../orders/order.model.js';
import { Product } from '../products/product.model.js';

const getUsersCollection = () => {
  if (!mongoose.connection.db) {
    throw new Error('DB_NOT_CONNECTED');
  }
  return mongoose.connection.db.collection('users');
};

const getAdminOverview = async () => {
  const usersCol = getUsersCollection();

  const [
    userRoleStats,
    totalProducts,
    storeStats,
    orderStats,
  ] = await Promise.all([
    usersCol
      .aggregate([
        {
          $group: {
            _id: '$role',
            count: { $sum: 1 },
          },
        },
      ])
      .toArray(),

    Product.countDocuments(),

    Product.aggregate([
      { $match: { storeName: { $exists: true, $ne: '' } } },
      { $group: { _id: '$storeName' } },
      { $count: 'totalStores' },
    ]),

    Order.aggregate([
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          pendingOrders: {
            $sum: { $cond: [{ $eq: ['$orderStatus', 'pending'] }, 1, 0] },
          },
          deliveredOrders: {
            $sum: { $cond: [{ $eq: ['$orderStatus', 'delivered'] }, 1, 0] },
          },
          totalRevenue: {
            $sum: {
              $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$totalAmount', 0],
            },
          },
        },
      },
    ]),
  ]);

  const roleCounts = userRoleStats.reduce(
    (acc: Record<string, number>, item: any) => {
      if (item._id) acc[item._id] = item.count;
      return acc;
    },
    {}
  );

  const totalStoreManagers = roleCounts.store_manager || 0;
  const totalStores = storeStats[0]?.totalStores ?? totalStoreManagers;

  const stats = orderStats[0] || {
    totalOrders: 0,
    pendingOrders: 0,
    deliveredOrders: 0,
    totalRevenue: 0,
  };

  return {
    totalCustomers: roleCounts.customer || 0,
    totalStoreManagers,
    totalStores,
    totalProducts,
    totalOrders: stats.totalOrders,
    pendingOrders: stats.pendingOrders,
    deliveredOrders: stats.deliveredOrders,
    totalRevenue: stats.totalRevenue,
  };
};

// const getAdminTransactions = async (paymentStatus?: string) => {
//   const filter: Record<string, any> = {};
//   if (paymentStatus && paymentStatus !== 'all') {
//     filter.paymentStatus = paymentStatus;
//   }

//   const orders = await Order.find(filter)
//     .sort({ createdAt: -1 })
//     .select('_id userId totalAmount paymentStatus transactionId orderStatus createdAt')
//     .lean();

//   if (orders.length === 0) return [];

  
//   const usersCol = getUsersCollection();
//   const userIds = Array.from(
//     new Set(orders.map((o: any) => String(o.userId)).filter(Boolean))
//   );

//   const objectIds = userIds
//     .filter((id) => Types.ObjectId.isValid(id))
//     .map((id) => new Types.ObjectId(id));

//   const users = await usersCol
//     .find(
//       { $or: [{ id: { $in: userIds } }, { _id: { $in: objectIds } }] },
//       { projection: { id: 1, name: 1, email: 1 } }
//     )
//     .toArray();

//   const userMap = new Map<string, any>();
//   users.forEach((u: any) => {
//     userMap.set(String(u._id), u);
//     if (u.id) userMap.set(String(u.id), u);
//   });

//   return orders.map((order: any) => {
//     const customer = userMap.get(String(order.userId)) || null;
//     return {
//       orderId: order._id,
//       transactionId: order.transactionId || null,
//       customer: customer
//         ? { _id: customer._id, name: customer.name, email: customer.email }
//         : null,
//       amount: order.totalAmount,
//       paymentStatus: order.paymentStatus,
//       orderStatus: order.orderStatus,
//       createdAt: order.createdAt,
//     };
//   });
// };

interface GetAdminTransactionsParams {
  paymentStatus?: string;
  search?: string;
  page?: number;
  limit?: number;
}

const getAdminTransactions = async (params: GetAdminTransactionsParams = {}) => {
  const page = Math.max(1, Number(params.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(params.limit) || 10));
  const skip = (page - 1) * limit;

  const matchStage: Record<string, any> = {};
  if (params.paymentStatus && params.paymentStatus !== 'all') {
    matchStage.paymentStatus = params.paymentStatus.toLowerCase();
  }

  const pipeline: any[] = [];
  if (Object.keys(matchStage).length > 0) {
    pipeline.push({ $match: matchStage });
  }

 
  pipeline.push(
    {
      $addFields: {
        amount: { $ifNull: ['$amount', '$totalAmount', 0] },
        customerName: { $ifNull: ['$customerName', '$deliveryAddress.fullName', 'Customer'] },
        customerEmail: { $ifNull: ['$customerEmail', ''] },
      },
    }
  );

  if (params.search && params.search.trim()) {
    const regex = new RegExp(params.search.trim(), 'i');
    pipeline.push({
      $match: {
        $or: [
          { orderNumber: regex },
          { transactionId: regex },
          { customerName: regex },
          { customerEmail: regex },
          { storeName: regex },
        ],
      },
    });
  }

  pipeline.push(
    { $sort: { createdAt: -1 } },
    {
      $facet: {
        transactions: [{ $skip: skip }, { $limit: limit }],
        meta: [
          {
            $group: {
              _id: null,
              total: { $sum: 1 },
              totalVolume: { $sum: '$amount' },
            },
          },
        ],
      },
    }
  );

  const [result] = await Order.aggregate(pipeline); // বা Transaction model
  const transactions = result?.transactions ?? [];
  const total = result?.meta?.[0]?.total ?? 0;
  const totalVolume = result?.meta?.[0]?.totalVolume ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    transactions,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasPrevPage: page > 1,
      hasNextPage: page < totalPages,
    },
    summary: {
      totalVolume,
    },
  };
};

const getManagerOverview = async (managerId: string) => {
  const [productStats, orderStats] = await Promise.all([
    Product.aggregate([
      {
        $match: {
          $or: [{ createdBy: managerId }, { storeManagerId: managerId }],
        },
      },
      {
        $group: {
          _id: null,
          totalProducts: { $sum: 1 },
          availableProducts: {
            $sum: { $cond: [{ $gt: ['$stock', 0] }, 1, 0] },
          },
          lowStockProducts: {
            $sum: {
              $cond: [
                { $and: [{ $gt: ['$stock', 0] }, { $lte: ['$stock', 10] }] },
                1,
                0,
              ],
            },
          },
          outOfStockProducts: {
            $sum: { $cond: [{ $eq: ['$stock', 0] }, 1, 0] },
          },
        },
      },
    ]),

    Order.aggregate([
      {
        $match: {
          $or: [
            { storeOwnerId: managerId },
            { 'items.storeOwnerId': managerId },
          ],
        },
      },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          pendingOrders: {
            $sum: { $cond: [{ $eq: ['$orderStatus', 'pending'] }, 1, 0] },
          },
          completedOrders: {
            $sum: { $cond: [{ $eq: ['$orderStatus', 'delivered'] }, 1, 0] },
          },
          totalSales: {
            $sum: {
              $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$totalAmount', 0],
            },
          },
        },
      },
    ]),
  ]);

  const pStats = productStats[0] || {
    totalProducts: 0,
    availableProducts: 0,
    lowStockProducts: 0,
    outOfStockProducts: 0,
  };

  const oStats = orderStats[0] || {
    totalOrders: 0,
    pendingOrders: 0,
    completedOrders: 0,
    totalSales: 0,
  };

  return {
    totalProducts: pStats.totalProducts,
    availableProducts: pStats.availableProducts,
    lowStockProducts: pStats.lowStockProducts,
    outOfStockProducts: pStats.outOfStockProducts,
    totalOrders: oStats.totalOrders,
    pendingOrders: oStats.pendingOrders,
    completedOrders: oStats.completedOrders,
    totalSales: oStats.totalSales,
  };
};

const getCustomerOverview = async (customerId: string) => {
  const [orderStats, recentOrders] = await Promise.all([
    Order.aggregate([
      { $match: { userId: customerId } },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          pendingOrders: {
            $sum: { $cond: [{ $eq: ['$orderStatus', 'pending'] }, 1, 0] },
          },
          completedOrders: {
            $sum: { $cond: [{ $eq: ['$orderStatus', 'delivered'] }, 1, 0] },
          },
          cancelledOrders: {
            $sum: {
              $cond: [
                { $in: ['$orderStatus', ['cancelled', 'canceled']] },
                1,
                0,
              ],
            },
          },
          totalSpent: {
            $sum: {
              $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$totalAmount', 0],
            },
          },
        },
      },
    ]),

    Order.find({ userId: customerId })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('_id totalAmount paymentStatus orderStatus createdAt')
      .lean(),
  ]);

  const stats = orderStats[0] || {
    totalOrders: 0,
    pendingOrders: 0,
    completedOrders: 0,
    cancelledOrders: 0,
    totalSpent: 0,
  };

  return {
    totalOrders: stats.totalOrders,
    pendingOrders: stats.pendingOrders,
    completedOrders: stats.completedOrders,
    cancelledOrders: stats.cancelledOrders,
    totalSpent: stats.totalSpent,
    recentOrders,
  };
};


export const DashboardService = {
  getAdminOverview,
  getAdminTransactions,
  getManagerOverview,
  getCustomerOverview
};
