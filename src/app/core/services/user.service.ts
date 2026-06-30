import { Injectable, inject } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import {
  AppModule,
  CreateRole,
  CreateUser,
  DepartmentPayload,
  DepartmentOption,
  Role,
  RolePermission,
  SetRolePermissions,
  UpdateMyProfile,
  UpdateUser,
  User,
} from '../models/user.models';
import { ApiClientService } from './api-client.service';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly api = inject(ApiClientService);

  getAll(): Observable<User[]> {
    return this.api.get<User[]>('/users').pipe(this.api.unwrap$());
  }

  getById(id: number): Observable<User> {
    return this.api.get<User>(`/users/${id}`).pipe(this.api.unwrap$());
  }

  create(dto: CreateUser): Observable<User> {
    return this.api.post<User>('/users', dto).pipe(this.api.unwrap$());
  }

  update(id: number, dto: UpdateUser): Observable<User> {
    return this.api.put<User>(`/users/${id}`, dto).pipe(this.api.unwrap$());
  }

  updateMyProfile(dto: UpdateMyProfile): Observable<User> {
    return this.api.put<User>('/users/me', dto).pipe(this.api.unwrap$());
  }

  uploadMyProfilePhoto(file: File): Observable<User> {
    const formData = new FormData();
    formData.append('file', file, file.name);
    return this.api.postForm<User>('/users/me/profile-photo', formData).pipe(this.api.unwrap$());
  }

  deleteMyProfilePhoto(): Observable<boolean> {
    return this.api.delete<boolean>('/users/me/profile-photo').pipe(this.api.unwrap$());
  }

  uploadUserProfilePhoto(userId: number, file: File): Observable<User> {
    const formData = new FormData();
    formData.append('file', file, file.name);
    return this.api.postForm<User>(`/users/${userId}/profile-photo`, formData).pipe(this.api.unwrap$());
  }

  deleteUserProfilePhoto(userId: number): Observable<boolean> {
    return this.api.delete<boolean>(`/users/${userId}/profile-photo`).pipe(this.api.unwrap$());
  }

  delete(id: number): Observable<boolean> {
    return this.api.delete<boolean>(`/users/${id}`).pipe(this.api.unwrap$());
  }

  getRoles(): Observable<Role[]> {
    return this.api.get<Role[]>('/users/roles').pipe(this.api.unwrap$());
  }

  getDepartments(): Observable<DepartmentOption[]> {
    return this.api.get<DepartmentOption[]>('/catalogs/departments').pipe(
      this.api.unwrap$(),
      catchError((err: { status?: number }) => {
        // Compatibilidad con API nueva que expone /users/departments.
        if (err?.status === 404) {
          return this.api.get<DepartmentOption[]>('/users/departments').pipe(this.api.unwrap$());
        }
        return throwError(() => err);
      }),
    );
  }

  createDepartment(dto: DepartmentPayload): Observable<DepartmentOption> {
    return this.api.post<DepartmentOption>('/users/departments', dto).pipe(this.api.unwrap$());
  }

  updateDepartment(id: number, dto: DepartmentPayload): Observable<DepartmentOption> {
    return this.api.put<DepartmentOption>(`/users/departments/${id}`, dto).pipe(this.api.unwrap$());
  }

  deleteDepartment(id: number): Observable<boolean> {
    return this.api.delete<boolean>(`/users/departments/${id}`).pipe(this.api.unwrap$());
  }

  createRole(dto: CreateRole): Observable<Role> {
    return this.api.post<Role>('/users/roles', dto).pipe(this.api.unwrap$());
  }

  updateRole(id: number, dto: CreateRole): Observable<Role> {
    return this.api.put<Role>(`/users/roles/${id}`, dto).pipe(this.api.unwrap$());
  }

  deleteRole(id: number): Observable<boolean> {
    return this.api.delete<boolean>(`/users/roles/${id}`).pipe(this.api.unwrap$());
  }

  getModules(): Observable<AppModule[]> {
    return this.api.get<AppModule[]>('/users/modules').pipe(this.api.unwrap$());
  }

  getRolePermissions(roleId: number): Observable<RolePermission[]> {
    return this.api.get<RolePermission[]>(`/users/roles/${roleId}/permissions`).pipe(this.api.unwrap$());
  }

  setRolePermissions(roleId: number, dto: SetRolePermissions): Observable<boolean> {
    return this.api.put<boolean>(`/users/roles/${roleId}/permissions`, dto).pipe(this.api.unwrap$());
  }

  resendEmailConfirmation(id: number): Observable<boolean> {
    return this.api.post<boolean>(`/users/${id}/resend-email-confirmation`, {}).pipe(this.api.unwrap$());
  }
}
