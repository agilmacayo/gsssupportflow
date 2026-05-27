/** Usuario maestro del sistema; no debe editarse ni eliminarse desde la UI. */
export function isProtectedUser(user: { username?: string; isMasterAdmin?: boolean } | null | undefined): boolean {
  if (!user) {
    return false;
  }
  const username = String(user.username ?? '').trim().toLowerCase();
  return user.isMasterAdmin === true || username === 'admin';
}
