import {
  AssignmentType,
  EquipmentStatus,
  InventoryMovementType,
  PurchaseRequestStatus,
  ReportType,
  TicketStatusCode,
} from '../../core/models/enums';

const TICKET_STATUS_ES: Record<TicketStatusCode, string> = {
  [TicketStatusCode.Open]: 'Abierto',
  [TicketStatusCode.Taken]: 'Tomado',
  [TicketStatusCode.InProgress]: 'En Proceso',
  [TicketStatusCode.Pending]: 'En Espera',
  [TicketStatusCode.Resolved]: 'Resuelto',
  [TicketStatusCode.Closed]: 'Cerrado',
};

const TICKET_STATUS_KEY_ES: Record<string, string> = {
  Open: 'Abierto',
  Taken: 'Tomado',
  InProgress: 'En Proceso',
  Pending: 'En Espera',
  Resolved: 'Resuelto',
  Closed: 'Cerrado',
};

const TICKET_PRIORITY_KEY_ES: Record<string, string> = {
  Low: 'Baja',
  Medium: 'Media',
  High: 'Alta',
  Critical: 'Crítica',
};

const REPORT_TYPE_KEY_ES: Record<string, string> = {
  Tickets: 'Tickets',
  Inventory: 'Inventario',
  Equipment: 'Equipos',
  Assignments: 'Asignaciones',
  Consumables: 'Consumibles',
  Projects: 'Proyectos',
};

const ASSIGNMENT_TYPE_KEY_ES: Record<string, string> = {
  User: 'Usuario',
  Department: 'Departamento',
  Location: 'Ubicación',
};

const INVENTORY_MOVEMENT_KEY_ES: Record<string, string> = {
  In: 'Entrada',
  Out: 'Salida',
  Adjustment: 'Ajuste',
};

const PURCHASE_REQUEST_STATUS_KEY_ES: Record<string, string> = {
  Draft: 'Borrador',
  Submitted: 'Enviada',
  Approved: 'Aprobada',
  Rejected: 'Rechazada',
  Ordered: 'Pedida',
  Received: 'Recibida',
};

const EQUIPMENT_STATUS_ES: Record<EquipmentStatus, string> = {
  [EquipmentStatus.Available]: 'Activo',
  [EquipmentStatus.Assigned]: 'En uso',
  [EquipmentStatus.Maintenance]: 'En reparación',
  [EquipmentStatus.Retired]: 'Inactivo',
};

const EQUIPMENT_STATUS_KEY_ES: Record<string, string> = {
  Available: 'Activo',
  Assigned: 'En uso',
  Maintenance: 'En reparación',
  Retired: 'Inactivo',
};

export function ticketStatusLabelEs(status: TicketStatusCode | number | string): string {
  const code = typeof status === 'string' ? Number(status) : status;
  if (!Number.isNaN(code) && TICKET_STATUS_ES[code as TicketStatusCode]) {
    return TICKET_STATUS_ES[code as TicketStatusCode];
  }
  return ticketStatusKeyLabelEs(String(status));
}

export function ticketStatusKeyLabelEs(key: string): string {
  return TICKET_STATUS_KEY_ES[key] ?? key;
}

export function ticketPriorityKeyLabelEs(key: string): string {
  return TICKET_PRIORITY_KEY_ES[key] ?? key;
}

export function reportTypeKeyLabelEs(key: string): string {
  return REPORT_TYPE_KEY_ES[key] ?? key;
}

export function assignmentTypeKeyLabelEs(key: string): string {
  return ASSIGNMENT_TYPE_KEY_ES[key] ?? key;
}

export function inventoryMovementKeyLabelEs(key: string): string {
  return INVENTORY_MOVEMENT_KEY_ES[key] ?? key;
}

export function purchaseRequestStatusKeyLabelEs(key: string): string {
  return PURCHASE_REQUEST_STATUS_KEY_ES[key] ?? key;
}

export function equipmentStatusLabelEs(status: EquipmentStatus | number | string): string {
  const code = typeof status === 'string' ? Number(status) : status;
  if (!Number.isNaN(code) && EQUIPMENT_STATUS_ES[code as EquipmentStatus]) {
    return EQUIPMENT_STATUS_ES[code as EquipmentStatus];
  }
  return equipmentStatusKeyLabelEs(String(status));
}

export function equipmentStatusKeyLabelEs(key: string): string {
  return EQUIPMENT_STATUS_KEY_ES[key] ?? key;
}

export function enumKeyOptions(
  enumObj: Record<string, string | number>,
  labelFn: (key: string) => string,
): { label: string; value: number }[] {
  return Object.entries(enumObj)
    .filter(([, v]) => typeof v === 'number')
    .map(([k, v]) => ({ label: labelFn(k), value: v as number }));
}

export function ticketStatusOptions(): { label: string; value: number }[] {
  return enumKeyOptions(TicketStatusCode, ticketStatusKeyLabelEs);
}

export function reportTypeOptions(): { label: string; value: number }[] {
  return enumKeyOptions(ReportType, reportTypeKeyLabelEs);
}

export function assignmentTypeOptions(): { label: string; value: number }[] {
  return enumKeyOptions(AssignmentType, assignmentTypeKeyLabelEs);
}

export function equipmentStatusOptions(): { label: string; value: number }[] {
  return enumKeyOptions(EquipmentStatus, equipmentStatusKeyLabelEs);
}

export function stockLevelLabel(current: number, minimum: number): 'Crítico' | 'Advertencia' | 'Normal' {
  if (current <= 0 || current < minimum * 0.5) return 'Crítico';
  if (current < minimum) return 'Advertencia';
  return 'Normal';
}

export function stockLevelClass(level: 'Crítico' | 'Advertencia' | 'Normal'): string {
  if (level === 'Crítico') return 'badge-high';
  if (level === 'Advertencia') return 'badge-medium';
  return 'badge-active';
}

export function formatDateEs(value: string | Date | undefined | null): string {
  if (!value) return '—';
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('es-VE', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function yesNoLabel(value: boolean | undefined | null): string {
  return value ? 'Sí' : 'No';
}
