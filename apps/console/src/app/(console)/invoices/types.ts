export type InvoiceStatus = 'ISSUED' | 'VOID';
export type InvoicePdfStatus = 'PENDING' | 'PROCESSING' | 'READY' | 'FAILED';
export type InvoiceEmailStatus = 'PENDING' | 'SENT' | 'FAILED';
export type TaxRegime = 'INTRA_STATE' | 'INTER_STATE';

export interface InvoiceItem {
  id: string;
  invoiceId: string;
  orderItemId: string | null;
  productId: string | null;
  variantId: string | null;
  title: string;
  sku: string;
  hsnCode: string | null;
  quantity: number;
  originalUnitPrice: number;
  unitPrice: number;
  grossAmount: number;
  productDiscount: number;
  finalInclusiveAmount: number;
  taxableAmount: number;
  gstRate: number;
  cgstRate: number;
  cgstAmount: number;
  sgstRate: number;
  sgstAmount: number;
  igstRate: number;
  igstAmount: number;
  totalTax: number;
  lineTotal: number;
  createdAt: string;
}

export interface InvoiceEmailDelivery {
  id: string;
  invoiceId: string;
  recipient: string;
  isOverride: boolean;
  requestedById: string | null;
  status: InvoiceEmailStatus;
  attempts: number;
  lastError: string | null;
  lastAttemptAt: string | null;
  sentAt: string | null;
  createdAt: string;
}

export interface AdminInvoiceListItem {
  id: string;
  invoiceNumber: string;
  financialYear: string;
  orderId: string;
  userId: string;
  status: InvoiceStatus;
  pdfStatus: InvoicePdfStatus;
  emailStatus: InvoiceEmailStatus;
  taxRegime: TaxRegime;
  currency: string;
  grandTotal: number;
  customerName: string;
  customerEmail: string;
  issuedAt: string;
  pdfGeneratedAt: string | null;
  voidedAt: string | null;
}

export interface InvoiceDetail {
  id: string;
  invoiceNumber: string;
  financialYear: string;
  templateVersion: string;
  orderId: string;
  userId: string;
  status: InvoiceStatus;
  pdfStatus: InvoicePdfStatus;
  emailStatus: InvoiceEmailStatus;
  taxRegime: TaxRegime;
  sellerGstin: string;
  sellerState: string;
  sellerStateCode: string;
  placeOfSupplyState: string;
  placeOfSupplyCode: string;
  currency: string;
  subtotalGross: number;
  productDiscountTotal: number;
  subtotalDiscounted: number;
  subtotalTaxable: number;
  shippingFee: number;
  shippingTaxable: number;
  shippingTax: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  taxTotal: number;
  grandTotal: number;
  customerCode: string;
  customerEmail: string;
  sellerSnapshot: Record<string, unknown>;
  billingAddress: Record<string, unknown>;
  shippingAddress: Record<string, unknown>;
  paymentSnapshot: Record<string, unknown>;
  issuedAt: string;
  pdfGenerationVersion: number;
  pdfGeneratedAt: string | null;
  pdfAttempts: number;
  pdfLastError: string | null;
  emailAttempts: number;
  emailLastError: string | null;
  emailLastAttemptAt: string | null;
  emailSentAt: string | null;
  emailLastRecipient: string | null;
  voidedAt: string | null;
  voidedById: string | null;
  voidReason: string | null;
  createdAt: string;
  updatedAt: string;
  items: InvoiceItem[];
  emailDeliveries?: InvoiceEmailDelivery[];
}

export interface InvoiceDownloadResponse {
  downloadUrl: string;
  fileName: string;
  expiresIn: number;
}

export interface GetInvoicesParams {
  page?: number;
  limit?: number;
  status?: InvoiceStatus;
  pdfStatus?: InvoicePdfStatus;
  orderId?: string;
  financialYear?: string;
  search?: string;
  from?: string;
  to?: string;
}
