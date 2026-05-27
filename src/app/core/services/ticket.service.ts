import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AssignTicket,
  CreateTicket,
  CreateTicketComment,
  Ticket,
  TicketAttachment,
  TicketComment,
  TicketHistory,
  UpdateTicket,
  UpdateTicketStatus,
} from '../models/ticket.models';
import { ApiClientService } from './api-client.service';

@Injectable({ providedIn: 'root' })
export class TicketService {
  private readonly api = inject(ApiClientService);

  getAll(): Observable<Ticket[]> {
    return this.api.get<Ticket[]>('/tickets').pipe(this.api.unwrap$());
  }

  getById(id: number): Observable<Ticket> {
    return this.api.get<Ticket>(`/tickets/${id}`).pipe(this.api.unwrap$());
  }

  create(dto: CreateTicket): Observable<Ticket> {
    return this.api.post<Ticket>('/tickets', dto).pipe(this.api.unwrap$());
  }

  update(id: number, dto: UpdateTicket): Observable<Ticket> {
    return this.api.put<Ticket>(`/tickets/${id}`, dto).pipe(this.api.unwrap$());
  }

  delete(id: number): Observable<boolean> {
    return this.api.delete<boolean>(`/tickets/${id}`).pipe(this.api.unwrap$());
  }

  getHistory(id: number): Observable<TicketHistory[]> {
    return this.api.get<TicketHistory[]>(`/tickets/${id}/history`).pipe(this.api.unwrap$());
  }

  getComments(id: number): Observable<TicketComment[]> {
    return this.api.get<TicketComment[]>(`/tickets/${id}/comments`).pipe(this.api.unwrap$());
  }

  addComment(id: number, dto: CreateTicketComment): Observable<TicketComment> {
    return this.api.post<TicketComment>(`/tickets/${id}/comments`, dto).pipe(this.api.unwrap$());
  }

  takeCase(id: number): Observable<Ticket> {
    return this.api.post<Ticket>(`/tickets/${id}/take-case`, {}).pipe(this.api.unwrap$());
  }

  assign(id: number, dto: AssignTicket): Observable<Ticket> {
    return this.api.post<Ticket>(`/tickets/${id}/assign`, dto).pipe(this.api.unwrap$());
  }

  close(id: number): Observable<Ticket> {
    return this.api.post<Ticket>(`/tickets/${id}/close`, {}).pipe(this.api.unwrap$());
  }

  updateStatus(id: number, dto: UpdateTicketStatus): Observable<Ticket> {
    return this.api.patch<Ticket>(`/tickets/${id}/status`, dto).pipe(this.api.unwrap$());
  }

  getAttachments(id: number): Observable<TicketAttachment[]> {
    return this.api.get<TicketAttachment[]>(`/tickets/${id}/attachments`).pipe(this.api.unwrap$());
  }

  uploadAttachment(id: number, file: File): Observable<TicketAttachment> {
    const formData = new FormData();
    formData.append('file', file);
    return this.api.postForm<TicketAttachment>(`/tickets/${id}/attachments`, formData).pipe(this.api.unwrap$());
  }

  downloadAttachment(ticketId: number, attachmentId: number): Observable<Blob> {
    return this.api.getBlob(`/tickets/${ticketId}/attachments/${attachmentId}/download`);
  }
}
