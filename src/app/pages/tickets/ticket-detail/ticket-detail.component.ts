import { DatePipe } from '@angular/common';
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
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectChange, MatSelectModule } from '@angular/material/select';
import { Editor, NgxEditorComponent, NgxEditorMenuComponent, Toolbar } from 'ngx-editor';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { HasPermissionDirective } from '../../../shared/directives/has-permission.directive';
import { TicketStatusCode } from '../../../core/models/enums';
import { ticketStatusOptions } from '../../../shared/utils/display-labels';
import { Ticket, TicketComment, TicketHistory } from '../../../core/models/ticket.models';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { TicketService } from '../../../core/services/ticket.service';

@Component({
  selector: 'app-ticket-detail',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatSelectModule,
    RouterLink,
    PageHeaderComponent,
    StatusBadgeComponent,
    NgxEditorComponent,
    NgxEditorMenuComponent,
    HasPermissionDirective,
    DatePipe,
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
  editor!: Editor;
  toolbar: Toolbar = [
    ['bold', 'italic'],
    ['ordered_list', 'bullet_list'],
    ['link'],
  ];

  readonly statusOptions = ticketStatusOptions();

  ngOnInit(): void {
    this.editor = new Editor();
    const id = +this.route.snapshot.paramMap.get('id')!;
    this.load(id);
  }

  ngOnDestroy(): void {
    this.editor?.destroy();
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

  updateStatus(status: TicketStatusCode): void {
    const id = this.ticket()?.id;
    if (!id) return;
    this.ticketService.updateStatus(id, { status }).subscribe({
      next: (t) => {
        this.ticket.set(t);
        this.confirmDialog.success('Estado actualizado');
        this.ticketService.getHistory(id).subscribe((h) => this.history.set(h));
      },
      error: (err: Error) => this.confirmDialog.error(err.message || 'No se pudo actualizar'),
    });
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
      },
      error: (err: Error) => {
        this.savingComment.set(false);
        this.confirmDialog.error(err.message || 'No se pudo agregar el comentario');
      },
    });
  }

  onStatusChange(event: MatSelectChange): void {
    this.updateStatus(event.value as TicketStatusCode);
  }

  closeTicket(): void {
    const id = this.ticket()?.id;
    if (!id) return;
    this.ticketService.close(id).subscribe({
      next: (t) => {
        this.ticket.set(t);
        this.confirmDialog.success('Ticket cerrado');
      },
      error: (err: Error) => this.confirmDialog.error(err.message || 'No se pudo cerrar el ticket'),
    });
  }
}
