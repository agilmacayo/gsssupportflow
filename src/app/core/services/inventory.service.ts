import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  Consumable,
  CreateConsumable,
  CreateInventoryMovement,
  CreatePrinterRefill,
  CreatePurchaseRequest,
  InventoryMovement,
  PrinterRefill,
  PurchaseRequest,
  UpdatePurchaseRequestStatus,
} from '../models/inventory.models';
import { ApiClientService } from './api-client.service';

@Injectable({ providedIn: 'root' })
export class InventoryService {
  private readonly api = inject(ApiClientService);

  getConsumables(): Observable<Consumable[]> {
    return this.api.get<Consumable[]>('/inventory/consumables').pipe(this.api.unwrap$());
  }

  getConsumable(id: number): Observable<Consumable> {
    return this.api.get<Consumable>(`/inventory/consumables/${id}`).pipe(this.api.unwrap$());
  }

  createConsumable(dto: CreateConsumable): Observable<Consumable> {
    return this.api.post<Consumable>('/inventory/consumables', dto).pipe(this.api.unwrap$());
  }

  updateConsumable(id: number, dto: CreateConsumable): Observable<Consumable> {
    return this.api.put<Consumable>(`/inventory/consumables/${id}`, dto).pipe(this.api.unwrap$());
  }

  deleteConsumable(id: number): Observable<boolean> {
    return this.api.delete<boolean>(`/inventory/consumables/${id}`).pipe(this.api.unwrap$());
  }

  createMovement(dto: CreateInventoryMovement): Observable<InventoryMovement> {
    return this.api.post<InventoryMovement>('/inventory/movements', dto).pipe(this.api.unwrap$());
  }

  getKardex(consumableId: number): Observable<InventoryMovement[]> {
    return this.api.get<InventoryMovement[]>(`/inventory/consumables/${consumableId}/kardex`).pipe(this.api.unwrap$());
  }

  getPurchaseRequests(): Observable<PurchaseRequest[]> {
    return this.api.get<PurchaseRequest[]>('/inventory/purchase-requests').pipe(this.api.unwrap$());
  }

  getPurchaseRequest(id: number): Observable<PurchaseRequest> {
    return this.api.get<PurchaseRequest>(`/inventory/purchase-requests/${id}`).pipe(this.api.unwrap$());
  }

  createPurchaseRequest(dto: CreatePurchaseRequest): Observable<PurchaseRequest> {
    return this.api.post<PurchaseRequest>('/inventory/purchase-requests', dto).pipe(this.api.unwrap$());
  }

  updatePurchaseRequest(id: number, dto: CreatePurchaseRequest): Observable<PurchaseRequest> {
    return this.api.put<PurchaseRequest>(`/inventory/purchase-requests/${id}`, dto).pipe(this.api.unwrap$());
  }

  updatePurchaseRequestStatus(id: number, dto: UpdatePurchaseRequestStatus): Observable<PurchaseRequest> {
    return this.api.patch<PurchaseRequest>(`/inventory/purchase-requests/${id}/status`, dto).pipe(this.api.unwrap$());
  }

  deletePurchaseRequest(id: number): Observable<boolean> {
    return this.api.delete<boolean>(`/inventory/purchase-requests/${id}`).pipe(this.api.unwrap$());
  }

  getPrinterRefills(): Observable<PrinterRefill[]> {
    return this.api.get<PrinterRefill[]>('/inventory/printer-refills').pipe(this.api.unwrap$());
  }

  createPrinterRefill(dto: CreatePrinterRefill): Observable<PrinterRefill> {
    return this.api.post<PrinterRefill>('/inventory/printer-refills', dto).pipe(this.api.unwrap$());
  }

  updatePrinterRefill(id: number, dto: CreatePrinterRefill): Observable<PrinterRefill> {
    return this.api.put<PrinterRefill>(`/inventory/printer-refills/${id}`, dto).pipe(this.api.unwrap$());
  }

  deletePrinterRefill(id: number): Observable<boolean> {
    return this.api.delete<boolean>(`/inventory/printer-refills/${id}`).pipe(this.api.unwrap$());
  }
}
