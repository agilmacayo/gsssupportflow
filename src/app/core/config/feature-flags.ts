/** Segmentos de ruta bajo /app deshabilitados temporalmente (menú y URL). */
export const TEMPORARILY_DISABLED_APP_ROUTES = [
  'equipment',
  'assignments',
  'consumables',
  'equipment-serialization',
  'inventory',
  'reports',
  'roles',
  'settings',
] as const;

export function isAppRouteDisabled(segment: string): boolean {
  return (TEMPORARILY_DISABLED_APP_ROUTES as readonly string[]).includes(segment);
}

export function isNavRouteDisabled(route?: string): boolean {
  if (!route) {
    return false;
  }
  const segment = route.replace(/^\/app\/?/, '').split('/')[0];
  return isAppRouteDisabled(segment);
}
