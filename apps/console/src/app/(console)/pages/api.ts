import { api, API_ROUTES, pageAdminRoutes } from '@/lib/api';
import type { CmsPage, CmsPageListItem, CreatePageInput, UpsertPageInput } from './types';

export const pageApi = {
  listPages: async (): Promise<CmsPageListItem[]> => {
    return api.get<CmsPageListItem[]>(API_ROUTES.ADMIN.PAGES, {
      cache: 'no-store',
    });
  },

  getPageBySlug: async (slug: string): Promise<CmsPage> => {
    return api.get<CmsPage>(pageAdminRoutes.bySlug(slug), {
      cache: 'no-store',
    });
  },

  createPage: async (body: CreatePageInput): Promise<CmsPage> => {
    return api.post<CmsPage>(API_ROUTES.ADMIN.PAGES, body);
  },

  upsertPage: async (slug: string, body: UpsertPageInput): Promise<CmsPage> => {
    return api.put<CmsPage>(pageAdminRoutes.bySlug(slug), body);
  },

  deletePage: async (slug: string): Promise<CmsPage> => {
    return api.delete<CmsPage>(pageAdminRoutes.bySlug(slug));
  },
};
