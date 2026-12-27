/**
 * API version configuration maintained centrally in the client.
 */
export const API_VERSION = 'v1';
export const API_PREFIX = `/api/${API_VERSION}`;

/**
 * Centralized static API endpoints matching the timmbr-core backend.
 */
export const API_ROUTES = {
  AUTH: {
    LOGIN: '/auth/login',
    REFRESH: '/auth/refresh',
    LOGOUT: '/auth/logout',
    VERIFY_EMAIL: '/auth/verify-email',
    RESEND_VERIFICATION: '/auth/resend-verification',
    FORGOT_PASSWORD: '/auth/forgot-password',
    VALIDATE_TOKEN: '/auth/validate-token',
    RESET_PASSWORD: '/auth/reset-password',
    CHANGE_PASSWORD: '/auth/change-password',
    ACCEPT_INVITE: '/auth/accept-invite',
    LOGOUT_ALL: '/auth/logout-all',
  },
  USER: {
    ME: '/user/me',
  },
  ADMIN: {
    USERS: '/admin/users',
    CATEGORIES: '/admin/categories',
    BRANDS: '/admin/brands',
    PRODUCTS: '/admin/products',
    ATTRIBUTE_DEFINITIONS: '/admin/attribute-definitions',
    PRODUCT_STATS: '/admin/products/stats',
    ORDERS: '/admin/orders',
    INVOICES: '/admin/invoices',
    PAGES: '/admin/pages',
    REVIEWS: '/admin/reviews',
    TRANSACTIONS: '/admin/transactions',
  },
  MEDIA: {
    PRESIGNED_URL: '/media/presigned-url',
    URL: '/media/url',
    ROOT: '/media',
  },
  INVENTORY: {
    BY_VARIANT: (variantId: string) => `/admin/inventory/${variantId}`,
    ADJUST: (variantId: string) => `/admin/inventory/${variantId}/adjust`,
    TRANSACTIONS: (variantId: string) => `/admin/inventory/${variantId}/transactions`,
  },
} as const;

/** Path builders for product admin sub-resources (under ADMIN.PRODUCTS). */
export const productAdminRoutes = {
  byId: (productId: string) => `${API_ROUTES.ADMIN.PRODUCTS}/${productId}`,
  variants: (productId: string) => `${API_ROUTES.ADMIN.PRODUCTS}/${productId}/variants`,
  variant: (productId: string, variantId: string) =>
    `${API_ROUTES.ADMIN.PRODUCTS}/${productId}/variants/${variantId}`,
  attributes: (productId: string) => `${API_ROUTES.ADMIN.PRODUCTS}/${productId}/attributes`,
  attributeByDefinition: (productId: string, definitionId: string) =>
    `${API_ROUTES.ADMIN.PRODUCTS}/${productId}/attributes/${definitionId}`,
  variantAttributes: (productId: string, variantId: string) =>
    `${API_ROUTES.ADMIN.PRODUCTS}/${productId}/variants/${variantId}/attributes`,
  variantAttributeByDefinition: (productId: string, variantId: string, definitionId: string) =>
    `${API_ROUTES.ADMIN.PRODUCTS}/${productId}/variants/${variantId}/attributes/${definitionId}`,
  imagesPresign: (productId: string) => `${API_ROUTES.ADMIN.PRODUCTS}/${productId}/images/presign`,
  images: (productId: string) => `${API_ROUTES.ADMIN.PRODUCTS}/${productId}/images`,
  imagePrimary: (productId: string, imageId: string) =>
    `${API_ROUTES.ADMIN.PRODUCTS}/${productId}/images/${imageId}/primary`,
} as const;

/** Path builders for order admin sub-resources (under ADMIN.ORDERS). */
export const orderAdminRoutes = {
  dashboardStats: `${API_ROUTES.ADMIN.ORDERS}/dashboard-stats`,
  byId: (orderId: string) => `${API_ROUTES.ADMIN.ORDERS}/${orderId}`,
  activities: (orderId: string) => `${API_ROUTES.ADMIN.ORDERS}/${orderId}/activities`,
  acknowledge: (orderId: string) => `${API_ROUTES.ADMIN.ORDERS}/${orderId}/acknowledge`,
  status: (orderId: string) => `${API_ROUTES.ADMIN.ORDERS}/${orderId}/status`,
  customerUpdates: (orderId: string) => `${API_ROUTES.ADMIN.ORDERS}/${orderId}/customer-updates`,
  cancel: (orderId: string) => `${API_ROUTES.ADMIN.ORDERS}/${orderId}/cancel`,
  cancelApprove: (orderId: string) => `${API_ROUTES.ADMIN.ORDERS}/${orderId}/cancel/approve`,
} as const;

/** Path builders for invoice admin sub-resources (under ADMIN.INVOICES). */
export const invoiceAdminRoutes = {
  byId: (invoiceId: string) => `${API_ROUTES.ADMIN.INVOICES}/${invoiceId}`,
  download: (invoiceId: string) => `${API_ROUTES.ADMIN.INVOICES}/${invoiceId}/download`,
  retryPdf: (invoiceId: string) => `${API_ROUTES.ADMIN.INVOICES}/${invoiceId}/retry-pdf`,
  resendEmail: (invoiceId: string) => `${API_ROUTES.ADMIN.INVOICES}/${invoiceId}/resend-email`,
  void: (invoiceId: string) => `${API_ROUTES.ADMIN.INVOICES}/${invoiceId}/void`,
} as const;

/** Path builders for CMS page admin sub-resources (under ADMIN.PAGES). */
export const pageAdminRoutes = {
  bySlug: (slug: string) => `${API_ROUTES.ADMIN.PAGES}/${encodeURIComponent(slug)}`,
} as const;

/** Path builders for review admin sub-resources (under ADMIN.REVIEWS). */
export const reviewAdminRoutes = {
  counts: `${API_ROUTES.ADMIN.REVIEWS}/counts`,
  byId: (reviewId: string) => `${API_ROUTES.ADMIN.REVIEWS}/${reviewId}`,
  approve: (reviewId: string) => `${API_ROUTES.ADMIN.REVIEWS}/${reviewId}/approve`,
  reject: (reviewId: string) => `${API_ROUTES.ADMIN.REVIEWS}/${reviewId}/reject`,
  hide: (reviewId: string) => `${API_ROUTES.ADMIN.REVIEWS}/${reviewId}/hide`,
  restore: (reviewId: string) => `${API_ROUTES.ADMIN.REVIEWS}/${reviewId}/restore`,
  approveRevision: (reviewId: string, revisionId: string) =>
    `${API_ROUTES.ADMIN.REVIEWS}/${reviewId}/revisions/${revisionId}/approve`,
  rejectRevision: (reviewId: string, revisionId: string) =>
    `${API_ROUTES.ADMIN.REVIEWS}/${reviewId}/revisions/${revisionId}/reject`,
  moderationHistory: (reviewId: string) =>
    `${API_ROUTES.ADMIN.REVIEWS}/${reviewId}/moderation-history`,
} as const;

/** Path builders for user admin sub-resources (under ADMIN.USERS). */
export const userAdminRoutes = {
  byId: (userId: string) => `${API_ROUTES.ADMIN.USERS}/${userId}`,
  staff: () => `${API_ROUTES.ADMIN.USERS}/staff`,
  resendInvite: (userId: string) => `${API_ROUTES.ADMIN.USERS}/${userId}/resend-invite`,
} as const;

export type ApiRoutes = typeof API_ROUTES;
