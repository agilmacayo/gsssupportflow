import { Injectable, inject } from '@angular/core';
import { Observable, catchError, forkJoin, map, of } from 'rxjs';
import {
  AssignTicket,
  CreateTicket,
  CreateTicketComment,
  UpdateTicketComment,
  Ticket,
  TicketAttachment,
  TicketComment,
  TicketCommentAttachment,
  TicketHistory,
  TicketManagementReport,
  TicketManagementReportFilters,
  UpdateTicket,
  UpdateTicketStatus,
} from '../models/ticket.models';
import { TicketStatusCode } from '../models/enums';
import {
  mapTicketComment,
  mapTicketCommentAttachment,
} from '../../shared/utils/ticket-comment-normalize.util';
import { mapTicket, mapTickets } from '../../shared/utils/ticket-normalize.util';
import { mapTicketAttachment } from '../../shared/utils/ticket-attachment-normalize.util';
import {
  isTicketInternalId,
  isTicketPublicId,
  ticketPublicIdFromApi,
} from '../../shared/utils/ticket-route.util';
import { ApiClientService } from './api-client.service';

@Injectable({ providedIn: 'root' })
export class TicketService {
  private readonly api = inject(ApiClientService);

  getAll(): Observable<Ticket[]> {
    return this.api.get<Ticket[]>('/tickets').pipe(this.api.unwrap$(), map(mapTickets));
  }

  /** Casos abiertos sin asignar (filtrado en API). */
  getTakeCases(): Observable<Ticket[]> {
    return this.api.get<Ticket[]>('/tickets/take-cases').pipe(this.api.unwrap$(), map(mapTickets));
  }

  getManagementReport(filters: TicketManagementReportFilters): Observable<TicketManagementReport> {
    const params: Record<string, string | number | boolean> = {};
    if (filters.assignedUserId != null) {
      params['assignedUserId'] = filters.assignedUserId;
    }
    if (filters.departmentId != null) {
      params['departmentId'] = filters.departmentId;
    }
    if (filters.status != null && Number(filters.status) > 0) {
      params['status'] = Number(filters.status as TicketStatusCode);
    }
    if (filters.from) {
      params['from'] = filters.from;
    }
    if (filters.to) {
      params['to'] = filters.to;
    }
    return this.api
      .get<TicketManagementReport>('/tickets/management-report', params)
      .pipe(this.api.unwrap$());
  }

  /** Tickets asignados al técnico autenticado que no están cerrados (filtrado en API). */
  getMyTickets(): Observable<Ticket[]> {
    return this.api.get<Ticket[]>('/tickets/my').pipe(this.api.unwrap$(), map(mapTickets));
  }

  /** Tickets asignados al técnico autenticado en estado cerrado (histórico). */
  getMyTicketsHistory(): Observable<Ticket[]> {
    return this.api.get<Ticket[]>('/tickets/my/history').pipe(this.api.unwrap$(), map(mapTickets));
  }

  /** Tickets creados por el usuario que no están cerrados (rol Usuario / solicitante). */
  getByCreator(userId: number): Observable<Ticket[]> {
    return this.api.get<Ticket[]>(`/tickets/by-creator/${userId}`).pipe(this.api.unwrap$(), map(mapTickets));
  }

  /** Tickets creados por el usuario en estado cerrado (histórico). */
  getByCreatorHistory(userId: number): Observable<Ticket[]> {
    return this.api
      .get<Ticket[]>(`/tickets/by-creator/${userId}/history`)
      .pipe(this.api.unwrap$(), map(mapTickets));
  }

  getByPublicId(publicId: string): Observable<Ticket> {
    const normalized = ticketPublicIdFromApi(publicId);
    return this.api.get<Ticket>(`/tickets/${normalized}`).pipe(this.api.unwrap$(), map(mapTicket));
  }

  /** Resuelve ticket por id interno (compatibilidad temporal en URL). */
  getByInternalId(id: number): Observable<Ticket> {
    return this.api.get<Ticket>(`/tickets/internal/${id}`).pipe(this.api.unwrap$(), map(mapTicket));
  }

  /** Carga ticket por PublicId (GUID) o id numérico en la ruta. */
  getByRef(ref: string): Observable<Ticket> {
    const trimmed = ref.trim();
    if (isTicketPublicId(trimmed)) {
      return this.getByPublicId(trimmed);
    }
    if (isTicketInternalId(trimmed)) {
      return this.getByInternalId(Number(trimmed));
    }
    throw new Error('Referencia de ticket no válida');
  }

  create(dto: CreateTicket): Observable<Ticket> {
    return this.api.post<Ticket>('/tickets', dto).pipe(this.api.unwrap$(), map(mapTicket));
  }

  update(ref: string, dto: UpdateTicket): Observable<Ticket> {
    const path = this.ticketMutationPath(ref, 'update');
    if (!path) {
      throw new Error('Referencia de ticket no válida para actualizar.');
    }
    return this.api.put<Ticket>(path, dto).pipe(this.api.unwrap$(), map(mapTicket));
  }

  delete(ref: string): Observable<boolean> {
    const path = this.ticketMutationPath(ref, 'delete');
    if (!path) {
      throw new Error('Referencia de ticket no válida para eliminar.');
    }
    return this.api.delete<boolean>(path).pipe(this.api.unwrap$());
  }

  /** Ruta PUT/DELETE: GUID público o id interno. */
  private ticketMutationPath(ref: string, _action: 'update' | 'delete'): string | null {
    const trimmed = ref?.trim() ?? '';
    const publicId = ticketPublicIdFromApi(trimmed);
    if (isTicketPublicId(publicId)) {
      return `/tickets/${publicId}`;
    }
    if (isTicketInternalId(trimmed)) {
      return `/tickets/internal/${trimmed}`;
    }
    return null;
  }

  getHistory(publicId: string): Observable<TicketHistory[]> {
    return this.api.get<TicketHistory[]>(`/tickets/${publicId}/history`).pipe(this.api.unwrap$());
  }

  getComments(publicId: string): Observable<TicketComment[]> {
    return this.api.get<TicketComment[]>(`/tickets/${publicId}/comments`).pipe(
      this.api.unwrap$(),
      map((list) => (list ?? []).map((item) => mapTicketComment(item))),
    );
  }

  addComment(publicId: string, dto: CreateTicketComment): Observable<TicketComment> {
    return this.api.post<TicketComment>(`/tickets/${publicId}/comments`, dto).pipe(
      this.api.unwrap$(),
      map((comment) => mapTicketComment(comment)),
    );
  }

  updateComment(
    publicId: string,
    commentId: number,
    dto: UpdateTicketComment,
  ): Observable<TicketComment> {
    return this.api
      .put<TicketComment>(`/tickets/${publicId}/comments/${commentId}`, dto)
      .pipe(
        this.api.unwrap$(),
        map((comment) => mapTicketComment(comment)),
      );
  }

  uploadTicketCommentAttachment(
    publicId: string,
    commentId: number,
    file: File,
  ): Observable<TicketCommentAttachment> {
    const formData = new FormData();
    formData.append('file', file);
    return this.api
      .postForm<TicketCommentAttachment>(
        `/tickets/${publicId}/comments/${commentId}/attachments`,
        formData,
      )
      .pipe(
        this.api.unwrap$(),
        map((item) => mapTicketCommentAttachment(item)),
      );
  }

  uploadTicketCommentAttachmentsBatch(
    publicId: string,
    commentId: number,
    files: File[],
  ): Observable<TicketCommentAttachment[]> {
    const formData = new FormData();
    for (const file of files) {
      formData.append('files', file);
    }
    return this.api
      .postForm<TicketCommentAttachment[]>(
        `/tickets/${publicId}/comments/${commentId}/attachments/batch`,
        formData,
      )
      .pipe(
        this.api.unwrap$(),
        map((list) => (list ?? []).map((item) => mapTicketCommentAttachment(item))),
      );
  }

  uploadTicketCommentAttachments(
    publicId: string,
    commentId: number,
    files: File[],
  ): Observable<TicketCommentAttachment[]> {
    if (!files.length) {
      return of([]);
    }
    if (files.length === 1) {
      return this.uploadTicketCommentAttachment(publicId, commentId, files[0]).pipe(
        map((item) => [item]),
      );
    }
    return this.uploadTicketCommentAttachmentsBatch(publicId, commentId, files).pipe(
      catchError(() =>
        forkJoin(files.map((file) => this.uploadTicketCommentAttachment(publicId, commentId, file))),
      ),
    );
  }

  deleteTicketCommentAttachment(
    publicId: string,
    commentId: number,
    attachmentId: number,
  ): Observable<boolean> {
    return this.api
      .delete<boolean>(`/tickets/${publicId}/comments/${commentId}/attachments/${attachmentId}`)
      .pipe(this.api.unwrap$());
  }

  deleteComment(publicId: string, commentId: number): Observable<boolean> {
    return this.api
      .delete<boolean>(`/tickets/${publicId}/comments/${commentId}`)
      .pipe(this.api.unwrap$());
  }

  takeCase(publicId: string): Observable<Ticket> {
    return this.api.post<Ticket>(`/tickets/${publicId}/take-case`, {}).pipe(this.api.unwrap$(), map(mapTicket));
  }

  assign(publicId: string, dto: AssignTicket): Observable<Ticket> {
    return this.api.post<Ticket>(`/tickets/${publicId}/assign`, dto).pipe(this.api.unwrap$(), map(mapTicket));
  }

  close(publicId: string): Observable<Ticket> {
    return this.api.post<Ticket>(`/tickets/${publicId}/close`, {}).pipe(this.api.unwrap$(), map(mapTicket));
  }

  updateStatus(publicId: string, dto: UpdateTicketStatus): Observable<Ticket> {
    return this.api.patch<Ticket>(`/tickets/${publicId}/status`, dto).pipe(this.api.unwrap$(), map(mapTicket));
  }

  getAttachments(publicId: string): Observable<TicketAttachment[]> {
    const normalized = ticketPublicIdFromApi(publicId);
    return this.api.get<TicketAttachment[]>(`/tickets/${normalized}/attachments`).pipe(
      this.api.unwrap$(),
      map((list) => (list ?? []).map((item) => mapTicketAttachment(item, normalized))),
    );
  }

  uploadAttachment(publicId: string, file: File): Observable<TicketAttachment> {
    const formData = new FormData();
    formData.append('file', file);
    return this.api.postForm<TicketAttachment>(`/tickets/${publicId}/attachments`, formData).pipe(this.api.unwrap$());
  }

  downloadAttachment(publicId: string, attachmentId: number): Observable<Blob> {
    return this.api.getBlob(`/tickets/${publicId}/attachments/${attachmentId}/download`);
  }
}
