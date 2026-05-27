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
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Editor, NgxEditorComponent, NgxEditorMenuComponent, Toolbar } from 'ngx-editor';
import { forkJoin, of, switchMap } from 'rxjs';
import { CreateTicket, Ticket } from '../../../core/models/ticket.models';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { TicketService } from '../../../core/services/ticket.service';
import { getApiErrorMessage } from '../../../core/utils/api-error-message';
import { CatalogSelectComponent } from '../../../shared/components/catalog-select/catalog-select.component';
import {
  FileUploadComponent,
  PendingUploadFile,
} from '../../../shared/components/file-upload/file-upload.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import {
  TICKET_DESCRIPTION_MAX,
  TICKET_TITLE_MAX,
  plainTextFromHtml,
  ticketDescriptionValidator,
  ticketPriorityIdValidators,
  ticketTitleValidators,
  ticketTypeIdValidators,
} from './ticket-form.validators';

@Component({
  selector: 'app-ticket-form',
  standalone: true,
  imports: [
    ReactiveFormsModule,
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
  readonly validationAlert = signal('');

  readonly titleMax = TICKET_TITLE_MAX;
  readonly descriptionMax = TICKET_DESCRIPTION_MAX;

  editor!: Editor;
  toolbar: Toolbar = [
    ['bold', 'italic', 'underline'],
    ['ordered_list', 'bullet_list'],
    ['link'],
  ];

  private ticketId: number | null = null;

  readonly form = this.fb.nonNullable.group({
    title: ['', ticketTitleValidators],
    description: ['', ticketDescriptionValidator],
    ticketTypeId: [null as number | null, ticketTypeIdValidators],
    ticketPriorityId: [null as number | null, ticketPriorityIdValidators],
    sendEmailCopy: [true],
  });

  ngOnInit(): void {
    this.editor = new Editor();
    this.form.controls.description.valueChanges.subscribe((v) => {
      this.validationAlert.set('');
      this.descriptionLength.set(plainTextFromHtml(v).length);
    });
    this.form.valueChanges.subscribe(() => this.validationAlert.set(''));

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
      this.validationAlert.set(this.buildValidationMessage());
      return;
    }

    const dto = this.buildPayload();
    if (!dto) {
      this.form.markAllAsTouched();
      this.validationAlert.set(this.buildValidationMessage());
      return;
    }

    this.validationAlert.set('');
    this.loading.set(true);

    const req =
      this.isEdit() && this.ticketId
        ? this.ticketService.update(this.ticketId, dto)
        : this.ticketService.create(dto);

    req
      .pipe(
        switchMap((t) => {
          const files = this.pendingFiles();
          if (!files.length) {
            return of(t);
          }
          return forkJoin(files.map((f) => this.ticketService.uploadAttachment(t.id, f.file))).pipe(
            switchMap(() => of(t)),
          );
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
        error: (err: unknown) => {
          this.loading.set(false);
          this.confirmDialog.error(getApiErrorMessage(err, 'No se pudo guardar el ticket'));
        },
      });
  }

  private buildPayload(): CreateTicket | null {
    const raw = this.form.getRawValue();
    const ticketTypeId = raw.ticketTypeId;
    const ticketPriorityId = raw.ticketPriorityId;

    if (!ticketTypeId || ticketTypeId <= 0 || !ticketPriorityId || ticketPriorityId <= 0) {
      return null;
    }

    const title = raw.title.trim();
    const description = (raw.description ?? '').trim();
    const plainDescription = plainTextFromHtml(description);

    if (!title || !plainDescription) {
      return null;
    }

    return {
      title,
      description,
      ticketTypeId,
      ticketPriorityId,
    };
  }

  private buildValidationMessage(): string {
    const controls = this.form.controls;
    if (controls.ticketTypeId.errors?.['catalogRequired']) {
      return 'Seleccione un tipo de solicitud.';
    }
    if (controls.ticketPriorityId.errors?.['catalogRequired']) {
      return 'Seleccione una prioridad.';
    }
    if (controls.title.errors?.['required']) {
      return 'El título es obligatorio.';
    }
    if (controls.title.errors?.['maxlength']) {
      return `El título no puede superar ${TICKET_TITLE_MAX} caracteres.`;
    }
    if (controls.description.errors?.['required']) {
      return 'La descripción es obligatoria.';
    }
    if (controls.description.errors?.['maxlength']) {
      return `La descripción no puede superar ${TICKET_DESCRIPTION_MAX} caracteres.`;
    }
    return 'Complete los campos obligatorios del ticket.';
  }
}
