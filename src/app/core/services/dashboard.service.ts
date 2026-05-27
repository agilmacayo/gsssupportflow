import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { InventoryDashboard, ProjectDashboard, TicketDashboard } from '../models/dashboard.models';
import { ApiClientService } from './api-client.service';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly api = inject(ApiClientService);

  getTickets(from?: string, to?: string): Observable<TicketDashboard> {
    const params: Record<string, string> = {};
    if (from) params['from'] = from;
    if (to) params['to'] = to;
    return this.api.get<TicketDashboard>('/dashboard/tickets', params).pipe(this.api.unwrap$());
  }

  getInventory(): Observable<InventoryDashboard> {
    return this.api.get<InventoryDashboard>('/dashboard/inventory').pipe(this.api.unwrap$());
  }

  getProjects(): Observable<ProjectDashboard> {
    return this.api.get<ProjectDashboard>('/dashboard/projects').pipe(this.api.unwrap$());
  }
}
