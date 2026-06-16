import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import {
  mapEquipmentAssignmentHistories,
  mapEquipmentAssignments,
} from '../../shared/utils/equipment-normalize.util';
import {
  CreateEquipment,
  CreateEquipmentAssignment,
  CreateEquipmentComponent,
  CreateEquipmentTemplate,
  Equipment,
  EquipmentAssignment,
  EquipmentAssignmentHistory,
  EquipmentComponent,
  EquipmentTemplate,
} from '../models/equipment.models';
import { ApiClientService } from './api-client.service';

@Injectable({ providedIn: 'root' })
export class EquipmentService {
  private readonly api = inject(ApiClientService);

  getTemplates(): Observable<EquipmentTemplate[]> {
    return this.api.get<EquipmentTemplate[]>('/equipment/templates').pipe(this.api.unwrap$());
  }

  getTemplate(id: number): Observable<EquipmentTemplate> {
    return this.api.get<EquipmentTemplate>(`/equipment/templates/${id}`).pipe(this.api.unwrap$());
  }

  createTemplate(dto: CreateEquipmentTemplate): Observable<EquipmentTemplate> {
    return this.api.post<EquipmentTemplate>('/equipment/templates', dto).pipe(this.api.unwrap$());
  }

  updateTemplate(id: number, dto: CreateEquipmentTemplate): Observable<EquipmentTemplate> {
    return this.api.put<EquipmentTemplate>(`/equipment/templates/${id}`, dto).pipe(this.api.unwrap$());
  }

  deleteTemplate(id: number): Observable<boolean> {
    return this.api.delete<boolean>(`/equipment/templates/${id}`).pipe(this.api.unwrap$());
  }

  getAll(): Observable<Equipment[]> {
    return this.api.get<Equipment[]>('/equipment').pipe(this.api.unwrap$());
  }

  getById(id: number): Observable<Equipment> {
    return this.api.get<Equipment>(`/equipment/${id}`).pipe(this.api.unwrap$());
  }

  create(dto: CreateEquipment): Observable<Equipment> {
    return this.api.post<Equipment>('/equipment', dto).pipe(this.api.unwrap$());
  }

  update(id: number, dto: CreateEquipment): Observable<Equipment> {
    return this.api.put<Equipment>(`/equipment/${id}`, dto).pipe(this.api.unwrap$());
  }

  delete(id: number): Observable<boolean> {
    return this.api.delete<boolean>(`/equipment/${id}`).pipe(this.api.unwrap$());
  }

  getComponents(equipmentId: number): Observable<EquipmentComponent[]> {
    return this.api.get<EquipmentComponent[]>(`/equipment/${equipmentId}/components`).pipe(this.api.unwrap$());
  }

  createComponent(dto: CreateEquipmentComponent): Observable<EquipmentComponent> {
    return this.api.post<EquipmentComponent>('/equipment/components', dto).pipe(this.api.unwrap$());
  }

  updateComponent(id: number, dto: CreateEquipmentComponent): Observable<EquipmentComponent> {
    return this.api.put<EquipmentComponent>(`/equipment/components/${id}`, dto).pipe(this.api.unwrap$());
  }

  deleteComponent(id: number): Observable<boolean> {
    return this.api.delete<boolean>(`/equipment/components/${id}`).pipe(this.api.unwrap$());
  }

  getAssignments(): Observable<EquipmentAssignment[]> {
    return this.api
      .get<EquipmentAssignment[]>('/equipment/assignments')
      .pipe(this.api.unwrap$(), map(mapEquipmentAssignments));
  }

  createAssignment(dto: CreateEquipmentAssignment): Observable<EquipmentAssignment> {
    return this.api.post<EquipmentAssignment>('/equipment/assignments', dto).pipe(this.api.unwrap$());
  }

  endAssignment(assignmentId: number): Observable<EquipmentAssignment> {
    return this.api.post<EquipmentAssignment>(`/equipment/assignments/${assignmentId}/end`, {}).pipe(this.api.unwrap$());
  }

  getAssignmentHistory(equipmentId: number): Observable<EquipmentAssignmentHistory[]> {
    return this.api
      .get<EquipmentAssignmentHistory[]>(`/equipment/${equipmentId}/assignment-history`)
      .pipe(this.api.unwrap$(), map(mapEquipmentAssignmentHistories));
  }
}
