import { environment } from '../../../environments/environment';

/**
 * Ruta relativa para ApiClientService (base .../api + path).
 * Acepta /api/projects/... o /projects/... o URL absoluta del API.
 */
export function toApiResourcePath(path: string | null | undefined): string {
  if (!path) {
    return '';
  }
  const apiBase = environment.apiUrl.replace(/\/$/, '');
  if (/^https?:\/\//i.test(path)) {
    if (path.startsWith(apiBase)) {
      const rest = path.slice(apiBase.length);
      return rest.startsWith('/') ? rest : `/${rest}`;
    }
    try {
      const url = new URL(path);
      const apiOrigin = environment.apiUrl.replace(/\/api\/?$/i, '');
      if (url.origin === apiOrigin || path.startsWith(apiOrigin)) {
        const rest = path.slice(apiOrigin.length);
        return rest.startsWith('/') ? rest : `/${rest}`;
      }
    } catch {
      return '';
    }
    return '';
  }
  if (path.startsWith('/api/')) {
    return path.slice(4);
  }
  return path.startsWith('/') ? path : `/${path}`;
}

/** Convierte rutas relativas del API (/api/...) en URL absoluta. */
export function toApiAbsoluteUrl(path: string | null | undefined): string {
  if (!path) {
    return '';
  }
  if (/^https?:\/\//i.test(path)) {
    return path;
  }
  const origin = environment.apiUrl.replace(/\/api\/?$/i, '');
  return path.startsWith('/') ? `${origin}${path}` : `${origin}/${path}`;
}
