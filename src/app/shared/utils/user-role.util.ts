/** Normaliza nombre de rol (sin acentos, minúsculas). */
export function normalizeRoleName(roleName: string | null | undefined): string {
  return (roleName ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

/** Usuario con rol técnico (asignable como responsable de tareas de proyecto). */
export function isTechnicianRole(roleName: string | null | undefined): boolean {
  const role = normalizeRoleName(roleName);
  if (!role) {
    return false;
  }
  return role === 'technician' || role === 'tecnico';
}

/** Rol Leader (líder técnico operativo). */
export function isLeaderRole(roleName: string | null | undefined): boolean {
  const role = normalizeRoleName(roleName);
  if (!role) {
    return false;
  }
  return role === 'leader' || role === 'lider';
}

/** Flujo de tickets igual al técnico: tomar caso, mis tickets, etc. */
export function hasTechnicianTicketWorkflowRole(roleName: string | null | undefined): boolean {
  return isTechnicianRole(roleName) || isLeaderRole(roleName);
}
