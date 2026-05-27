import { AssignmentType, ComponentType, EquipmentStatus } from './enums';

export interface EquipmentTemplate {
  id: number;
  name: string;
  cpu?: string;
  ram?: string;
  storage?: string;
  screen?: string;
  operatingSystem?: string;
  specifications?: string;
}

export interface CreateEquipmentTemplate {
  name: string;
  cpu?: string;
  ram?: string;
  storage?: string;
  screen?: string;
  operatingSystem?: string;
  specifications?: string;
}

export interface Equipment {
  id: number;
  internalCode: string;
  serial: string;
  barcode?: string;
  templateId: number;
  brandId: number;
  modelId: number;
  colorId: number;
  status: EquipmentStatus;
  locationId: number;
  purchaseDate?: string;
}

export interface CreateEquipment {
  internalCode: string;
  serial: string;
  barcode?: string;
  templateId: number;
  brandId: number;
  modelId: number;
  colorId: number;
  status: EquipmentStatus;
  locationId: number;
  purchaseDate?: string;
}

export interface EquipmentComponent {
  id: number;
  equipmentId: number;
  componentType: ComponentType;
  serial?: string;
  description?: string;
}

export interface CreateEquipmentComponent {
  equipmentId: number;
  componentType: ComponentType;
  serial?: string;
  description?: string;
}

export interface EquipmentAssignment {
  id: number;
  equipmentId: number;
  assignmentType: AssignmentType;
  userId?: number;
  departmentId?: number;
  locationId?: number;
  assignedAt: string;
  endedAt?: string;
}

export interface CreateEquipmentAssignment {
  equipmentId: number;
  assignmentType: AssignmentType;
  userId?: number;
  departmentId?: number;
  locationId?: number;
}

export interface EquipmentAssignmentHistory {
  id: number;
  equipmentId: number;
  assignmentType: AssignmentType;
  assignedAt: string;
  endedAt?: string;
}
