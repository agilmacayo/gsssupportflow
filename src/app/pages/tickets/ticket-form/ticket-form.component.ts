import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Editor, NgxEditorComponent, NgxEditorMenuComponent, Toolbar } from 'ngx-editor';
import { Observable, catchError, forkJoin, map, of, switchMap, throwError } from 'rxjs';
import { SessionService } from '../../../core/auth/session.service';
import { CreateTicket, Ticket } from '../../../core/models/ticket.models';
import { CatalogService } from '../../../core/services/catalog.service';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { TicketService } from '../../../core/services/ticket.service';
import { getApiErrorMessage } from '../../../core/utils/api-error-message';
import { CatalogSelectComponent } from '../../../shared/components/catalog-select/catalog-select.component';
import {
  FileUploadComponent,
  PendingUploadFile,
} from '../../../shared/components/file-upload/file-upload.component';
import { EmojiPickerComponent } from '../../../shared/components/emoji-picker/emoji-picker.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { insertEmojiInNgxEditor } from '../../../shared/utils/emoji-insert.util';
import { stripImagesFromHtml } from '../../../shared/utils/ngx-editor-paste-files.util';
import {
  createNgxEditorWithSpellcheck,
  patchNgxEditorSpellcheck,
} from '../../../shared/utils/ngx-editor-spellcheck.util';
import {
  attachmentWarningAfterSave,
  attachmentWarningMissingPublicId,
  isTicketSaveError,
  TicketSaveError,
} from '../../../shared/utils/ticket-save-error.util';
import {
  isTicketPublicId,
  ticketApiRef,
  ticketDetailPath,
  ticketPublicIdFromApi,
} from '../../../shared/utils/ticket-route.util';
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
    EmojiPickerComponent,
  ],
  templateUrl: './ticket-form.component.html',
  styleUrl: './ticket-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TicketFormComponent implements OnInit, AfterViewInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly ticketService = inject(TicketService);
  private readonly catalogService = inject(CatalogService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  readonly sessionService = inject(SessionService);

  readonly modalMode = input(false);
  private readonly editorHost = viewChild<ElementRef<HTMLElement>>('editorHost');
  private readonly fileUpload = viewChild(FileUploadComponent);
  private spellcheckObserver?: MutationObserver;
  /** Referencia del ticket al editar en modal (GUID o id). */
  readonly editTicketRef = input<string | null>(null);
  readonly closed = output<void>();
  readonly saved = output<Ticket>();

  readonly loading = signal(false);
  readonly loadingTicket = signal(false);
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

  /** Referencia para API (GUID preferido). */
  private ticketApiRefValue: string | null = null;

  readonly form = this.fb.nonNullable.group({
    title: ['', ticketTitleValidators],
    description: ['', ticketDescriptionValidator],
    ticketTypeId: [null as number | null, ticketTypeIdValidators],
    ticketPriorityId: [null as number | null, ticketPriorityIdValidators],
  });

  ngOnInit(): void {
    this.editor = createNgxEditorWithSpellcheck({
      onPasteFiles: (files) => this.fileUpload()?.addExternalFiles(files),
    });
    this.form.controls.title.valueChanges.subscribe((value) => {
      const upper = (value ?? '').toUpperCase();
      if (value !== upper) {
        this.form.controls.title.setValue(upper, { emitEvent: false });
      }
    });
    this.form.controls.description.valueChanges.subscribe((v) => {
      this.validationAlert.set('');
      this.descriptionLength.set(plainTextFromHtml(v).length);
    });
    this.form.valueChanges.subscribe(() => this.validationAlert.set(''));

    const editing =
      !!this.editTicketRef()?.trim() ||
      !!this.route.snapshot.paramMap.get('ticketRef')?.trim();
    if (editing) {
      this.isEdit.set(true);
    }

    if (this.sessionService.isEndUser() && !editing) {
      this.form.controls.ticketPriorityId.clearValidators();
      this.form.controls.ticketPriorityId.updateValueAndValidity({ emitEvent: false });
      this.applyDefaultPriorityForEndUser();
    }

    if (this.modalMode()) {
      const ref = this.editTicketRef()?.trim();
      if (ref) {
        this.loadTicketForEdit(ref);
      }
      return;
    }

    const ticketRef = this.route.snapshot.paramMap.get('ticketRef')?.trim();
    if (ticketRef) {
      this.loadTicketForEdit(ticketRef);
    }
  }

  private loadTicketForEdit(ticketRef: string): void {
    this.isEdit.set(true);
    this.loadingTicket.set(true);
    this.ticketService.getByRef(ticketRef).subscribe({
      next: (t) => {
        this.loadingTicket.set(false);
        this.ticketApiRefValue = ticketApiRef(t);
        this.form.patchValue({
          title: (t.title ?? '').toUpperCase(),
          description: t.description,
          ticketTypeId: t.ticketTypeId,
          ticketPriorityId: t.ticketPriorityId,
        });
        queueMicrotask(() => patchNgxEditorSpellcheck(this.editor));
        if (!this.modalMode()) {
          const canonical = ticketPublicIdFromApi(t.publicId);
          if (isTicketPublicId(canonical) && ticketRef.toLowerCase() !== canonical) {
            void this.router.navigate([...ticketDetailPath(t), 'edit'], { replaceUrl: true });
          }
        }
      },
      error: (err: unknown) => {
        this.loadingTicket.set(false);
        this.confirmDialog.error(getApiErrorMessage(err, 'No se pudo cargar el ticket'));
        if (this.modalMode()) {
          this.closed.emit();
        }
      },
    });
  }

  ngAfterViewInit(): void {
    this.bindSpellcheckToEditor();
  }

  ngOnDestroy(): void {
    this.spellcheckObserver?.disconnect();
    this.editor?.destroy();
  }

  onDescriptionFocus(): void {
    patchNgxEditorSpellcheck(this.editor);
  }

  private bindSpellcheckToEditor(): void {
    const apply = (): void => patchNgxEditorSpellcheck(this.editor);
    apply();
    queueMicrotask(apply);
    window.setTimeout(apply, 100);
    window.setTimeout(apply, 400);

    const host = this.editorHost()?.nativeElement;
    if (!host) {
      return;
    }
    this.spellcheckObserver?.disconnect();
    this.spellcheckObserver = new MutationObserver(() => apply());
    this.spellcheckObserver.observe(host, { childList: true, subtree: true });
  }

  onFilesChanged(files: PendingUploadFile[]): void {
    this.pendingFiles.set(files);
  }

  onDescriptionEmoji(emoji: string): void {
    insertEmojiInNgxEditor(this.editor, emoji);
  }

  cancel(): void {
    if (this.modalMode()) {
      this.closed.emit();
      return;
    }
    void this.router.navigate(['/app/tickets/my']);
  }

  submit(): void {
    if (
      this.sessionService.isEndUser() &&
      !this.isEdit() &&
      !this.form.controls.ticketPriorityId.value
    ) {
      this.validationAlert.set('Espere un momento e intente enviar de nuevo.');
      return;
    }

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

    this.saveTicket(dto).pipe(switchMap((t) => this.uploadAttachmentsIfAny(t))).subscribe({
      next: (result) => {
        this.loading.set(false);
        if (result.attachmentWarning) {
          this.finishSaveWithAttachmentWarning(result.ticket, result.attachmentWarning);
          return;
        }
        this.finishSaveSuccess(result.ticket);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        const message = isTicketSaveError(err)
          ? err.message
          : getApiErrorMessage(
              err,
              this.isEdit() ? 'No se pudo actualizar el ticket.' : 'No se pudo crear el ticket.',
            );
        this.confirmDialog.error(message);
      },
    });
  }

  private saveTicket(dto: CreateTicket): Observable<Ticket> {
    const stage = this.isEdit() ? 'update' : 'create';
    const req =
      this.isEdit() && this.ticketApiRefValue
        ? this.ticketService.update(this.ticketApiRefValue, dto)
        : this.ticketService.create(dto);

    return req.pipe(
      catchError((err: unknown) => throwError(() => new TicketSaveError(stage, err))),
    );
  }

  private uploadAttachmentsIfAny(
    ticket: Ticket,
  ): Observable<{ ticket: Ticket; attachmentWarning: string | null }> {
    const files = this.pendingFiles();
    if (!files.length) {
      return of({ ticket, attachmentWarning: null });
    }

    const ref = ticketApiRef(ticket);
    if (!isTicketPublicId(ref)) {
      return of({
        ticket,
        attachmentWarning: attachmentWarningMissingPublicId(ticket.id),
      });
    }

    return forkJoin(files.map((f) => this.ticketService.uploadAttachment(ref, f.file))).pipe(
      map(() => ({ ticket, attachmentWarning: null })),
      catchError((err: unknown) =>
        of({
          ticket,
          attachmentWarning: attachmentWarningAfterSave(ticket.id, err),
        }),
      ),
    );
  }

  private finishSaveSuccess(ticket: Ticket): void {
    this.pendingFiles.set([]);
    if (this.modalMode()) {
      this.confirmDialog.success(
        this.isEdit() ? 'Ticket actualizado correctamente' : 'Ticket creado correctamente',
      );
      this.saved.emit(ticket);
      return;
    }
    this.confirmDialog.success(
      this.isEdit() ? 'Ticket actualizado correctamente' : 'Ticket creado correctamente',
    );
    void this.router.navigate(ticketDetailPath(ticket));
  }

  private finishSaveWithAttachmentWarning(ticket: Ticket, warning: string): void {
    this.pendingFiles.set([]);
    this.confirmDialog.warning(warning, 'Ticket guardado');
    if (this.modalMode()) {
      this.saved.emit(ticket);
      return;
    }
    void this.router.navigate(ticketDetailPath(ticket));
  }

  private applyDefaultPriorityForEndUser(): void {
    this.catalogService.getAll('ticket-priorities').subscribe({
      next: (items) => {
        const normalized = (name: string) =>
          name
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .trim()
            .toLowerCase();
        const low =
          items.find((i) => normalized(i.name).includes('baja')) ??
          items.find((i) => normalized(i.name).includes('low')) ??
          items[0];
        if (low) {
          this.form.controls.ticketPriorityId.setValue(low.id, { emitEvent: false });
        }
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
    const description = stripImagesFromHtml((raw.description ?? '').trim());
    const plainDescription = plainTextFromHtml(description);

    if (!title || !plainDescription) {
      return null;
    }

    return {
      title: title.toUpperCase(),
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
    if (
      !this.sessionService.isEndUser() &&
      controls.ticketPriorityId.errors?.['catalogRequired']
    ) {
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
