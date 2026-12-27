export interface PageSectionPayload {
  type: string;
  [key: string]: unknown;
}

export interface CmsPageListItem {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  isActive: boolean;
  sectionCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CmsPage {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  isActive: boolean;
  sections: PageSectionPayload[];
  createdAt: string;
  updatedAt: string;
}

export interface CreatePageInput {
  slug: string;
  title: string;
  description?: string;
  isActive?: boolean;
  sections?: PageSectionPayload[];
}

export interface UpsertPageInput {
  title?: string;
  description?: string;
  isActive?: boolean;
  sections?: PageSectionPayload[];
}
