import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Organization, UpdateOrganization } from '../models/organization.models';
import { ApiClientService } from './api-client.service';

@Injectable({ providedIn: 'root' })
export class OrganizationService {
  private readonly api = inject(ApiClientService);

  get(): Observable<Organization> {
    return this.api.get<Organization>('/organization').pipe(this.api.unwrap$());
  }

  update(dto: UpdateOrganization): Observable<Organization> {
    return this.api.put<Organization>('/organization', dto).pipe(this.api.unwrap$());
  }
}
