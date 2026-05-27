import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Editor, NgxEditorComponent, NgxEditorMenuComponent, Toolbar } from 'ngx-editor';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { HasPermissionDirective } from '../../../shared/directives/has-permission.directive';
import { TicketStatusCode } from '../../../core/models/enums';
import { formatDateTimeEs, ticketPriorityBadgeClass } from '../../../shared/utils/display-labels';
import { Ticket, TicketComment, TicketHistory } from '../../../core/models/ticket.models';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { TicketService } from '../../../core/services/ticket.service';

@Component({
  selector: 'app-ticket-detail',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    StatusBadgeComponent,
    NgxEditorComponent,
    NgxEditorMenuComponent,
    HasPermissionDirective,
  ],
  templateUrl: './ticket-detail.component.html',
  styleUrl: './ticket-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TicketDetailComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly ticketService = inject(TicketService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  readonly ticket = signal<Ticket | null>(null);
  readonly comments = signal<TicketComment[]>([]);
  readonly history = signal<TicketHistory[]>([]);
  readonly loading = signal(true);
  readonly savingComment = signal(false);

  readonly commentControl = new FormControl('');
  readonly TicketStatusCode = TicketStatusCode;
  editor!: Editor;
  toolbar: Toolbar = [
    ['bold', 'italic'],
    ['ordered_list', 'bullet_list'],
    ['link'],
  ];

  readonly formatDateTime = formatDateTimeEs;
  readonly priorityClass = ticketPriorityBadgeClass;

  ngOnInit(): void {
    this.editor = new Editor();
    const id = +this.route.snapshot.paramMap.get('id')!;
    this.load(id);
  }

  ngOnDestroy(): void {
    this.editor?.destroy();
  }

  historyActionLabel(action: string): string {
    const map: Record<string, string> = {
      Created: 'Creado',
      Attachment: 'Adjunto',
      StatusChanged: 'Cambio de estado',
      Assigned: 'Asignado',
      Closed: 'Cerrado',
      Comment: 'Comentario',
    };
    return map[action] ?? action;
  }

  private load(id: number): void {
    this.loading.set(true);
    this.ticketService.getById(id).subscribe({
      next: (t) => {
        this.ticket.set(t);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
    this.ticketService.getComments(id).subscribe((c) => this.comments.set(c));
    this.ticketService.getHistory(id).subscribe((h) => this.history.set(h));
  }

  addComment(): void {
    const id = this.ticket()?.id;
    const content = this.commentControl.value?.trim();
    if (!id || !content) return;
    this.savingComment.set(true);
    this.ticketService.addComment(id, { content }).subscribe({
      next: (c) => {
        this.comments.update((list) => [...list, c]);
        this.commentControl.reset();
        this.savingComment.set(false);
        this.ticketService.getHistory(id).subscribe((h) => this.history.set(h));
      },
      error: (err: Error) => {
        this.savingComment.set(false);
        this.confirmDialog.error(err.message || 'No se pudo agregar el comentario');
      },
    });
  }

  closeTicket(): void {
    const id = this.ticket()?.id;
    if (!id) return;
    this.ticketService.close(id).subscribe({
      next: (t) => {
        this.ticket.set(t);
        this.confirmDialog.success('Ticket cerrado');
        this.ticketService.getHistory(id).subscribe((h) => this.history.set(h));
      },
      error: (err: Error) => this.confirmDialog.error(err.message || 'No se pudo cerrar el ticket'),
    });
  }
}
