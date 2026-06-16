export interface CatalogItem {
  id: number;
  name: string;
  description?: string;
  brandId?: number;
  brandName?: string;
  categoryId?: number;
  hexCode?: string;
}

export interface CreateCatalogItem {
  name: string;
  description?: string;
  brandId?: number;
  categoryId?: number;
  hexCode?: string;
}

export type EquipmentCatalogResource = 'brands' | 'models' | 'colors';

export interface CatalogMasterConfig {
  resource: EquipmentCatalogResource;
  title: string;
  subtitle: string;
  exportFileName: string;
  createLabel: string;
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
