import { api, API_ROUTES, orderAdminRoutes } from '@/lib/api';
import type { PaginatedResult } from '@/types/api';
import type {
  AdminOrder,
  ApproveCancellationInput,
  CancelOrderInput,
  CancelOrderResponse,
  CreateCustomerUpdateInput,
  CreateOrderActivityInput,
  GetOrdersParams,
  OrderActivity,
  OrderDashboardStats,
  OrderDetail,
  OrderTimeline,
  UpdateOrderStatusInput,
} from './types';

function normalizePaginated(
  res: PaginatedResult<AdminOrder> | AdminOrder[],
): PaginatedResult<AdminOrder> {
  if (Array.isArray(res)) {
    return {
      data: res,
      meta: {
        page: 1,
        limit: res.length,
        total: res.length,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    };
  }
  return res;
}

export const orderApi = {
  getDashboardStats: async (): Promise<OrderDashboardStats> => {
    return api.get<OrderDashboardStats>(orderAdminRoutes.dashboardStats, {
      cache: 'no-store',
    });
  },

  getOrders: async (params?: GetOrdersParams): Promise<PaginatedResult<AdminOrder>> => {
    const res = await api.get<PaginatedResult<AdminOrder> | AdminOrder[]>(API_ROUTES.ADMIN.ORDERS, {
      params: {
        page: params?.page,
        limit: params?.limit ?? 20,
        search: params?.search,
        status: params?.status?.length ? params.status.join(',') : undefined,
        unacknowledgedOnly: params?.unacknowledgedOnly ? true : undefined,
        paidOnly: params?.paidOnly ? true : undefined,
        sortBy: params?.sortBy,
        order: params?.order,
      },
      next: { revalidate: 60, tags: ['orders'] },
    });
    return normalizePaginated(res);
  },

  getOrderById: async (orderId: string): Promise<OrderDetail> => {
    return api.get<OrderDetail>(orderAdminRoutes.byId(orderId), {
      next: { revalidate: 30, tags: [`order-${orderId}`] },
    });
  },

  getOrderActivities: async (orderId: string): Promise<OrderTimeline> => {
    return api.get<OrderTimeline>(orderAdminRoutes.activities(orderId), {
      cache: 'no-store',
    });
  },

  acknowledgeOrder: async (orderId: string): Promise<OrderDetail> => {
    return api.post<OrderDetail>(orderAdminRoutes.acknowledge(orderId), {});
  },

  updateOrderStatus: async (
    orderId: string,
    body: UpdateOrderStatusInput,
  ): Promise<OrderDetail> => {
    return api.patch<OrderDetail>(orderAdminRoutes.status(orderId), body);
  },

  recordOrderActivity: async (
    orderId: string,
    body: CreateOrderActivityInput,
  ): Promise<OrderActivity> => {
    return api.post<OrderActivity>(orderAdminRoutes.activities(orderId), body);
  },

  sendCustomerUpdate: async (
    orderId: string,
    body: CreateCustomerUpdateInput,
  ): Promise<OrderActivity> => {
    return api.post<OrderActivity>(orderAdminRoutes.customerUpdates(orderId), body);
  },

  cancelOrder: async (orderId: string, body: CancelOrderInput): Promise<CancelOrderResponse> => {
    return api.post<CancelOrderResponse>(orderAdminRoutes.cancel(orderId), body);
  },

  approveCancellation: async (
    orderId: string,
    body: ApproveCancellationInput = {},
  ): Promise<CancelOrderResponse> => {
    return api.post<CancelOrderResponse>(orderAdminRoutes.cancelApprove(orderId), body);
  },
};
