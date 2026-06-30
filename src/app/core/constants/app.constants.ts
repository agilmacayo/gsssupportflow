export const APP_CONSTANTS = {
  masterAdminClaim: 'IsMasterAdmin',
  tokenStorageKey: 'gss_access_token',
  refreshTokenStorageKey: 'gss_refresh_token',
  expiresAtStorageKey: 'gss_expires_at',
  userStorageKey: 'gss_user',
  roleIdStorageKey: 'gss_role_id',
  defaultPageSize: 10,
  allowedFileExtensions: ['.pdf', '.doc', '.docx', '.xlsx', '.png', '.jpg', '.zip'],
  profilePhotoExtensions: ['.png', '.jpg', '.jpeg', '.webp', '.gif'],
  maxProfilePhotoSizeMb: 5,
};

export const PUBLIC_API_PATHS = [
  '/auth/login',
  '/auth/refresh',
  '/auth/recover-password',
  '/auth/change-password',
  '/auth/confirm-email',
  '/auth/resend-email-confirmation',
];
