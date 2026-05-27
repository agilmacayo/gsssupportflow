import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  OnInit,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Editor, NgxEditorComponent, NgxEditorMenuComponent, Toolbar } from 'ngx-editor';
import { forkJoin, of, switchMap } from 'rxjs';
import { CatalogSelectComponent } from '../../../shared/components/catalog-select/catalog-select.component';
import {
  FileUploadComponent,
  PendingUploadFile,
} from '../../../shared/components/file-upload/file-upload.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { Ticket } from '../../../core/models/ticket.models';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { TicketService } from '../../../core/services/ticket.service';

@Component({
  selector: 'app-ticket-form',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    PageHeaderComponent,
    CatalogSelectComponent,
    NgxEditorComponent,
    NgxEditorMenuComponent,
    FileUploadComponent,
  ],
  templateUrl: './ticket-form.component.html',
  styleUrl: './ticket-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TicketFormComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly ticketService = inject(TicketService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  readonly modalMode = input(false);
  readonly closed = output<void>();
  readonly created = output<Ticket>();

  readonly loading = signal(false);
  readonly isEdit = signal(false);
  readonly pendingFiles = signal<PendingUploadFile[]>([]);
  readonly descriptionLength = signal(0);

  editor!: Editor;
  toolbar: Toolbar = [
    ['bold', 'italic', 'underline'],
    ['ordered_list', 'bullet_list'],
    ['link'],
  ];

  private ticketId: number | null = null;

  readonly form = this.fb.nonNullable.group({
    title: ['', Validators.required],
    description: ['', Validators.required],
    ticketTypeId: [0, Validators.required],
    ticketPriorityId: [0, Validators.required],
    sendEmailCopy: [true],
  });

  ngOnInit(): void {
    this.editor = new Editor();
    this.form.controls.description.valueChanges.subscribe((v) => {
      const text = (v ?? '').replace(/<[^>]+>/g, '').trim();
      this.descriptionLength.set(text.length);
    });

    if (this.modalMode()) {
      return;
    }

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.isEdit.set(true);
      this.ticketId = +id;
      this.ticketService.getById(this.ticketId).subscribe({
        next: (t) =>
          this.form.patchValue({
            title: t.title,
            description: t.description,
            ticketTypeId: t.ticketTypeId,
            ticketPriorityId: t.ticketPriorityId,
          }),
      });
    }
  }

  ngOnDestroy(): void {
    this.editor?.destroy();
  }

  onFilesChanged(files: PendingUploadFile[]): void {
    this.pendingFiles.set(files);
  }

  cancel(): void {
    if (this.modalMode()) {
      this.closed.emit();
      return;
    }
    void this.router.navigate(['/app/tickets/my']);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    const { sendEmailCopy, ...dto } = this.form.getRawValue();
    void sendEmailCopy;

    const req =
      this.isEdit() && this.ticketId
        ? this.ticketService.update(this.ticketId, dto)
        : this.ticketService.create(dto);

    req
      .pipe(
        switchMap((t) => {
          const files = this.pendingFiles();
          if (!files.length) return of(t);
          return forkJoin(
            files.map((f) => this.ticketService.uploadAttachment(t.id, f.file)),
          ).pipe(switchMap(() => of(t)));
        }),
      )
      .subscribe({
        next: (t) => {
          this.loading.set(false);
          if (this.modalMode()) {
            this.confirmDialog.success('Ticket enviado correctamente');
            this.created.emit(t);
            return;
          }
          this.confirmDialog.success(this.isEdit() ? 'Ticket actualizado' : 'Ticket enviado correctamente');
          void this.router.navigate(['/app/tickets', t.id]);
        },
        error: (err: Error) => {
          this.loading.set(false);
          this.confirmDialog.error(err.message || 'No se pudo guardar el ticket');
        },
      });
  }
}
