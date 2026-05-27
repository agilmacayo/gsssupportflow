export interface CatalogItem {
  id: number;
  name: string;
  description?: string;
  brandId?: number;
  categoryId?: number;
}

export interface CreateCatalogItem {
  name: string;
  description?: string;
  brandId?: number;
  categoryId?: number;
}

export type CatalogResource =
  | 'brands'
  | 'models'
  | 'colors'
  | 'locations'
  | 'departments'
  | 'ticket-types'
  | 'ticket-priorities'
  | 'equipment-categories'
  | 'equipment-types';
