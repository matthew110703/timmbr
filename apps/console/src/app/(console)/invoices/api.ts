import { api, API_ROUTES, invoiceAdminRoutes } from '@/lib/api';
import type { PaginatedResult } from '@/types/api';
import type {
  AdminInvoiceListItem,
  GetInvoicesParams,
  InvoiceDetail,
  InvoiceDownloadResponse,
  InvoiceEmailDelivery,
} from './types';

export const invoiceApi = {
  getInvoices: async (
    params?: GetInvoicesParams,
  ): Promise<PaginatedResult<AdminInvoiceListItem>> => {
    return api.get<PaginatedResult<AdminInvoiceListItem>>(API_ROUTES.ADMIN.INVOICES, {
      params: {
        page: params?.page,
        limit: params?.limit ?? 20,
        status: params?.status,
        pdfStatus: params?.pdfStatus,
        orderId: params?.orderId,
        financialYear: params?.financialYear || undefined,
        search: params?.search || undefined,
        from: params?.from,
        to: params?.to,
      },
      cache: 'no-store',
    });
  },

  getInvoiceById: async (invoiceId: string): Promise<InvoiceDetail> => {
    return api.get<InvoiceDetail>(invoiceAdminRoutes.byId(invoiceId), {
      cache: 'no-store',
    });
  },

  getDownloadUrl: async (invoiceId: string): Promise<InvoiceDownloadResponse> => {
    return api.get<InvoiceDownloadResponse>(invoiceAdminRoutes.download(invoiceId), {
      cache: 'no-store',
    });
  },

  retryPdf: async (invoiceId: string): Promise<InvoiceDetail> => {
    return api.post<InvoiceDetail>(invoiceAdminRoutes.retryPdf(invoiceId), {});
  },

  resendEmail: async (invoiceId: string, recipient?: string): Promise<InvoiceEmailDelivery> => {
    return api.post<InvoiceEmailDelivery>(
      invoiceAdminRoutes.resendEmail(invoiceId),
      recipient ? { recipient } : {},
    );
  },

  voidInvoice: async (invoiceId: string, reason: string): Promise<InvoiceDetail> => {
    return api.patch<InvoiceDetail>(invoiceAdminRoutes.void(invoiceId), {
      reason,
    });
  },
};
