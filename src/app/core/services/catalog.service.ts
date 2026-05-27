import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CatalogItem, CatalogResource, CreateCatalogItem } from '../models/catalog.models';
import { ApiClientService } from './api-client.service';

@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly api = inject(ApiClientService);

  getAll(resource: CatalogResource): Observable<CatalogItem[]> {
    return this.api.get<CatalogItem[]>(`/catalogs/${resource}`).pipe(this.api.unwrap$());
  }

  create(resource: CatalogResource, dto: CreateCatalogItem): Observable<CatalogItem> {
    return this.api.post<CatalogItem>(`/catalogs/${resource}`, dto).pipe(this.api.unwrap$());
  }

  update(resource: CatalogResource, id: number, dto: CreateCatalogItem): Observable<CatalogItem> {
    return this.api.put<CatalogItem>(`/catalogs/${resource}/${id}`, dto).pipe(this.api.unwrap$());
  }

  delete(resource: CatalogResource, id: number): Observable<boolean> {
    return this.api.delete<boolean>(`/catalogs/${resource}/${id}`).pipe(this.api.unwrap$());
  }
}
