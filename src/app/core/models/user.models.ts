export interface User {
  id: number;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  isActive: boolean;
  isMasterAdmin: boolean;
  emailConfirmed: boolean;
  roleId: number;
  roleName: string;
}

export interface CreateUser {
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  password: string;
  roleId: number;
  isActive?: boolean;
}

export interface UpdateUser {
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  roleId: number;
  isActive: boolean;
}

/** Actualización del perfil propio (PUT /users/me). */
export interface UpdateMyProfile {
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
}

export interface Role {
  id: number;
  name: string;
  description?: string;
}

export interface CreateRole {
  name: string;
  description?: string;
}

export interface ModuleAction {
  id: number;
  name: string;
  code: string;
}

export interface AppModule {
  id: number;
  name: string;
  code: string;
  actions: ModuleAction[];
}

export interface RolePermission {
  id: number;
  roleId: number;
  moduleId: number;
  moduleCode: string;
  actionId: number;
  actionCode: string;
}

export interface RolePermissionItem {
  moduleId: number;
  actionId: number;
}

export interface SetRolePermissions {
  permissions: RolePermissionItem[];
}
