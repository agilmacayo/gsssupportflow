import { InventoryMovementType, PurchaseRequestStatus } from './enums';

export interface Consumable {
  id: number;
  name: string;
  sku?: string;
  unit?: string;
  currentStock: number;
  minimumStock: number;
}

export interface CreateConsumable {
  name: string;
  sku?: string;
  unit?: string;
  currentStock: number;
  minimumStock: number;
}

export interface InventoryMovement {
  id: number;
  consumableId: number;
  movementType: InventoryMovementType;
  quantity: number;
  balanceAfter: number;
  reference?: string;
  notes?: string;
  createdAt: string;
}

export interface CreateInventoryMovement {
  consumableId: number;
  movementType: InventoryMovementType;
  quantity: number;
  reference?: string;
  notes?: string;
}

export interface PurchaseRequest {
  id: number;
  title: string;
  description?: string;
  status: PurchaseRequestStatus;
  requestedByUserId: number;
  requestedByUserName?: string;
  estimatedCost?: number;
  createdAt: string;
}

export interface CreatePurchaseRequest {
  title: string;
  description?: string;
  estimatedCost?: number;
}

export interface UpdatePurchaseRequestStatus {
  status: PurchaseRequestStatus;
}

export interface PrinterRefill {
  id: number;
  printerName: string;
  consumableId: number;
  quantity: number;
  refilledAt: string;
  notes?: string;
}

export interface CreatePrinterRefill {
  printerName: string;
  consumableId: number;
  quantity: number;
  notes?: string;
}
