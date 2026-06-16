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

/** Formato: dd/mm/yyyy hh:mm:ss AM/PM */
export function ticketPriorityBadgeClass(name: string | null | undefined): string {
  const n = (name ?? '').toLowerCase();
  if (n.includes('alta') || n.includes('high')) return 'badge-high';
  if (n.includes('baja') || n.includes('low')) return 'badge-low';
  return 'badge-medium';
}

export function formatDateTimeEs(value: string | Date | undefined | null): string {
  if (!value) return '—';
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);

  const pad = (n: number) => String(n).padStart(2, '0');
  const day = pad(d.getDate());
  const month = pad(d.getMonth() + 1);
  const year = d.getFullYear();

  const hours24 = d.getHours();
  const period = hours24 >= 12 ? 'PM' : 'AM';
  let hours12 = hours24 % 12;
  if (hours12 === 0) {
    hours12 = 12;
  }

  return `${day}/${month}/${year} ${pad(hours12)}:${pad(d.getMinutes())}:${pad(d.getSeconds())} ${period}`;
}

export function yesNoLabel(value: boolean | undefined | null): string {
  return value ? 'Sí' : 'No';
}

const ROLE_LABEL_ES: Record<string, string> = {
  Admin: 'Administrador',
  User: 'Usuario',
  Technician: 'Técnico',
  Tecnico: 'Técnico',
  'Master Administrator': 'Administrador maestro',
};

/** Etiquetas de columnas Kanban (API suele devolver inglés). */
export function boardColumnLabelEs(name: string): string {
  const n = name.trim().toLowerCase();
  const exact: Record<string, string> = {
    pending: 'Pendiente',
    analysis: 'En Análisis',
    development: 'En desarrollo',
    'in development': 'En desarrollo',
    review: 'Revisión',
    completed: 'Completado',
    done: 'Completado',
    finished: 'Finalizado',
    backlog: 'Pendientes',
  };
  if (exact[n]) {
    return exact[n];
  }
  if (n.includes('pending') || n.includes('pendiente')) return 'Pendiente';
  if (n.includes('analysis') || n.includes('análisis') || n.includes('analisis')) return 'En Análisis';
  if (n.includes('develop') || n.includes('desarrollo')) return 'En desarrollo';
  if (n.includes('review') || n.includes('revis')) return 'Revisión';
  if (n.includes('complet') || n.includes('done') || n.includes('finish') || n.includes('final')) {
    return 'Completado';
  }
  return name;
}

/** Columna final del flujo (Completado); los técnicos no pueden mover tareas aquí. */
export function isCompletedBoardColumn(name: string): boolean {
  const n = name.trim().toLowerCase();
  if (n === 'completed' || n === 'done' || n === 'finished') {
    return true;
  }
  return (
    (n.includes('complet') && !n.includes('incomplet')) ||
    n.includes('done') ||
    n.includes('finish') ||
    n.includes('finaliz')
  );
}

/** Clase CSS del encabezado Kanban según nombre de columna del API. */
export function boardColumnToneClass(name: string): string {
  const n = name.trim().toLowerCase();
  if (n.includes('pending') || n.includes('pendiente') || n.includes('iniciar') || n.includes('backlog')) {
    return 'tone-pending';
  }
  if (n.includes('analysis') || n.includes('análisis') || n.includes('analisis')) {
    return 'tone-analysis';
  }
  if (n.includes('develop') || n.includes('desarrollo') || n.includes('progreso')) {
    return 'tone-progress';
  }
  if (n.includes('desarrollad') || n.includes('hecho')) {
    return 'tone-developed';
  }
  if (n.includes('review') || n.includes('revis')) {
    return 'tone-review';
  }
  if (n.includes('complet') || n.includes('done') || n.includes('finish') || n.includes('final') || n.includes('cerrad')) {
    return 'tone-done';
  }
  return 'tone-default';
}

export function roleNameLabelEs(name: string | null | undefined): string {
  if (!name?.trim()) return '';
  const trimmed = name.trim();
  return ROLE_LABEL_ES[trimmed] ?? ROLE_LABEL_ES[trimmed.replace(/\s+/g, ' ')] ?? trimmed;
}

/** Nombres de usuario predefinidos del sistema (semilla en inglés). */
export function userDisplayNameEs(name: string | null | undefined): string {
  if (!name?.trim()) return '';
  const trimmed = name.trim();
  return ROLE_LABEL_ES[trimmed] ?? trimmed;
}

export function ticketPriorityLabelEs(name: string | null | undefined): string {
  if (!name?.trim()) return 'Media';
  const key = name.trim();
  const fromKey = ticketPriorityKeyLabelEs(key);
  if (fromKey !== key) return fromKey;
  const n = key.toLowerCase();
  if (n.includes('alta') || n.includes('high')) return 'Alta';
  if (n.includes('baja') || n.includes('low')) return 'Baja';
  if (n.includes('crit')) return 'Crítica';
  if (n.includes('media') || n.includes('medium')) return 'Media';
  return key;
}
