import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnDestroy,
  OnInit,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { Editor, NgxEditorComponent, NgxEditorMenuComponent, Toolbar } from 'ngx-editor';
import { forkJoin, of, switchMap } from 'rxjs';
import { ProjectParticipant, TaskAttachment, TaskItem } from '../../../core/models/project.models';
import { CatalogService } from '../../../core/services/catalog.service';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { ProjectService } from '../../../core/services/project.service';
import { getApiErrorMessage } from '../../../core/utils/api-error-message';
import { DateInputComponent } from '../../../shared/components/date-input/date-input.component';
import { EmojiPickerComponent } from '../../../shared/components/emoji-picker/emoji-picker.component';
import {
  FileUploadComponent,
  PendingUploadFile,
} from '../../../shared/components/file-upload/file-upload.component';
import { toApiAbsoluteUrl } from '../../../shared/utils/api-url.util';
import { todayIsoDate } from '../../../shared/utils/date-input.util';
import { ticketPriorityLabelEs } from '../../../shared/utils/display-labels';
import { insertEmojiInNgxEditor } from '../../../shared/utils/emoji-insert.util';
import {
  buildNgxEditorDescriptionPayload,
  readNgxEditorPlainText,
} from '../../../shared/utils/ngx-editor-content.util';
import { createNgxEditorWithSpellcheck } from '../../../shared/utils/ngx-editor-spellcheck.util';
import { plainTextFromHtml } from '../../../shared/validators/form.validators';
import {
  TASK_DESCRIPTION_MAX,
  TASK_TITLE_MAX,
  taskDescriptionValidator,
  taskTitleValidators,
} from './project-task-form.validators';

export interface ProjectTaskFormData {
  projectId: number;
  boardColumnId: number;
  columnName: string;
  taskId?: number;
  /** Participantes del proyecto (evita otra petición si ya están en el tablero). */
  participants?: ProjectParticipant[];
}

@Component({
  selector: 'app-project-task-form',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    NgxEditorComponent,
    NgxEditorMenuComponent,
    FileUploadComponent,
    EmojiPickerComponent,
    DateInputComponent,
  ],
  templateUrl: './project-task-form.component.html',
  styleUrl: './project-task-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectTaskFormComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly projectService = inject(ProjectService);
  private readonly catalogService = inject(CatalogService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  readonly dialogRef = inject(MatDialogRef<ProjectTaskFormComponent>);
  readonly data = inject<ProjectTaskFormData>(MAT_DIALOG_DATA);
  private readonly fileUpload = viewChild(FileUploadComponent);

  readonly participants = signal<ProjectParticipant[]>([]);
  private pendingResponsibleName: string | null = null;
  readonly priorities = signal<{ id: number; label: string }[]>([]);
  readonly saving = signal(false);
  readonly loadingTask = signal(false);
  readonly isEdit = signal(false);
  readonly pendingFiles = signal<PendingUploadFile[]>([]);
  readonly existingAttachments = signal<TaskAttachment[]>([]);
  readonly descriptionLength = signal(0);
  readonly validationAlert = signal('');

  readonly titleMax = TASK_TITLE_MAX;
  readonly descriptionMax = TASK_DESCRIPTION_MAX;
  readonly resolveApiUrl = toApiAbsoluteUrl;

  editor!: Editor;
  toolbar: Toolbar = [
    ['bold', 'italic'],
    ['ordered_list', 'bullet_list'],
    ['link'],
  ];

  readonly form = this.fb.nonNullable.group({
    title: ['', taskTitleValidators],
    description: ['', taskDescriptionValidator],
    responsibleUserId: [0],
    dueDate: [''],
    ticketPriorityId: [0],
  });

  ngOnInit(): void {
    this.editor = createNgxEditorWithSpellcheck({
      onPasteFiles: (files) => this.fileUpload()?.addExternalFiles(files),
    });
    this.editor.update.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.refreshDescriptionLength();
    });
    this.form.controls.description.valueChanges.subscribe(() => {
      this.validationAlert.set('');
      this.refreshDescriptionLength();
    });
    this.form.valueChanges.subscribe(() => this.validationAlert.set(''));

    this.catalogService.getAll('ticket-priorities').subscribe({
      next: (items) => {
        this.priorities.set(
          items.map((item) => ({ id: item.id, label: ticketPriorityLabelEs(item.name) })),
        );
        if (!this.data.taskId) {
          this.applyDefaultPriority(items);
        }
      },
      error: () => this.priorities.set([]),
    });

    this.loadParticipants();

    if (this.data.taskId) {
      this.isEdit.set(true);
      this.loadTask(this.data.taskId);
    } else {
      this.form.patchValue({ dueDate: todayIsoDate() });
    }
  }

  ngOnDestroy(): void {
    this.editor?.destroy();
  }

  onFilesChanged(files: PendingUploadFile[]): void {
    this.pendingFiles.set(files);
  }

  onDescriptionEmoji(emoji: string): void {
    insertEmojiInNgxEditor(this.editor, emoji);
    this.refreshDescriptionLength();
  }

  formatFileSize(bytes: number): string {
    if (bytes < 1024) {
      return `${bytes} B`;
    }
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  async removeExistingAttachment(attachment: TaskAttachment): Promise<void> {
    const taskId = this.data.taskId;
    if (!taskId) {
      return;
    }
    const ok = await this.confirmDialog.confirm(
      'Eliminar adjunto',
      `¿Eliminar el archivo "${attachment.fileName}"?`,
    );
    if (!ok) {
      return;
    }
    this.projectService.deleteTaskAttachment(taskId, attachment.id).subscribe({
      next: () => {
        this.existingAttachments.update((list) => list.filter((a) => a.id !== attachment.id));
        void this.confirmDialog.success('Adjunto eliminado');
      },
      error: (err: Error) =>
        void this.confirmDialog.error(err.message || 'No se pudo eliminar el adjunto'),
    });
  }

  submit(): void {
    const descriptionHtml = buildNgxEditorDescriptionPayload(
      this.editor,
      this.form.controls.description,
    );
    this.refreshDescriptionLength();
    this.form.controls.description.updateValueAndValidity({ emitEvent: false });

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.validationAlert.set(this.buildValidationMessage());
      return;
    }

    const raw = this.form.getRawValue();
    const title = raw.title.trim();
    const plainDescription = readNgxEditorPlainText(this.editor, descriptionHtml ?? '');

    if (plainDescription && !descriptionHtml) {
      void this.confirmDialog.error(
        'No se pudo leer la descripción del editor. Intente escribir de nuevo.',
      );
      return;
    }

    const dto = {
      boardColumnId: this.data.boardColumnId,
      title,
      description: plainDescription ? descriptionHtml : undefined,
      responsibleUserId: raw.responsibleUserId > 0 ? raw.responsibleUserId : undefined,
      ticketPriorityId: raw.ticketPriorityId > 0 ? raw.ticketPriorityId : undefined,
      dueDate: raw.dueDate || undefined,
    };

    this.validationAlert.set('');
    this.saving.set(true);

    const save$ =
      this.isEdit() && this.data.taskId
        ? this.projectService.updateTask(this.data.taskId, dto)
        : this.projectService.createTask(this.data.projectId, dto);

    save$
      .pipe(
        switchMap((task) => {
          const files = this.pendingFiles();
          if (!files.length) {
            return of(task);
          }
          return forkJoin(files.map((f) => this.projectService.uploadTaskAttachment(task.id, f.file))).pipe(
            switchMap(() => of(task)),
          );
        }),
      )
      .subscribe({
        next: (task) => {
          this.saving.set(false);
          this.dialogRef.close(task);
        },
        error: (err: unknown) => {
          this.saving.set(false);
          void this.confirmDialog.error(
            getApiErrorMessage(
              err,
              this.isEdit() ? 'No se pudo actualizar la tarea' : 'No se pudo crear la tarea',
            ),
          );
        },
      });
  }

  private loadTask(taskId: number): void {
    this.loadingTask.set(true);
    this.projectService.getTaskById(taskId).subscribe({
      next: (task) => {
        this.applyTask(task);
        this.loadingTask.set(false);
      },
      error: (err: unknown) => {
        this.loadingTask.set(false);
        void this.confirmDialog.error(getApiErrorMessage(err, 'No se pudo cargar la tarea'));
      },
    });
  }

  private applyTask(task: TaskItem): void {
    if (task.responsibleUserId && task.responsibleUserName) {
      this.pendingResponsibleName = task.responsibleUserName;
    }
    this.form.patchValue({
      title: task.title,
      description: task.description ?? '',
      responsibleUserId: task.responsibleUserId ?? 0,
      ticketPriorityId: task.ticketPriorityId ?? 0,
      dueDate: task.dueDate ? task.dueDate.slice(0, 10) : '',
    });
    this.ensureResponsibleInParticipants();
    this.refreshDescriptionLength();

    const fromTask = task.attachments ?? [];
    if (fromTask.length) {
      this.existingAttachments.set(fromTask);
      return;
    }

    this.projectService.getTaskAttachments(task.id).subscribe({
      next: (list) => this.existingAttachments.set(list),
      error: () => this.existingAttachments.set([]),
    });
  }

  private applyDefaultPriority(items: { id: number; name: string }[]): void {
    const norm = (name: string) =>
      name
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim()
        .toLowerCase();
    const medium =
      items.find((i) => norm(i.name).includes('medium')) ??
      items.find((i) => norm(i.name).includes('media')) ??
      items[0];
    if (medium) {
      this.form.patchValue({ ticketPriorityId: medium.id });
    }
  }

  private loadParticipants(): void {
    if (this.data.participants?.length) {
      this.participants.set(this.sortParticipants(this.data.participants));
      this.ensureResponsibleInParticipants();
      return;
    }

    this.projectService.getById(this.data.projectId).subscribe({
      next: (detail) => {
        this.participants.set(this.sortParticipants(detail.participants ?? []));
        this.ensureResponsibleInParticipants();
      },
      error: () => this.participants.set([]),
    });
  }

  private ensureResponsibleInParticipants(): void {
    const responsibleId = this.form.controls.responsibleUserId.value;
    if (responsibleId <= 0) {
      return;
    }
    if (this.participants().some((p) => p.userId === responsibleId)) {
      return;
    }
    const userName = this.pendingResponsibleName?.trim() || `Usuario #${responsibleId}`;
    this.participants.update((list) =>
      this.sortParticipants([
        ...list,
        { userId: responsibleId, userName, roleName: '' },
      ]),
    );
  }

  private sortParticipants(list: ProjectParticipant[]): ProjectParticipant[] {
    return [...list].sort((a, b) =>
      a.userName.localeCompare(b.userName, 'es', { sensitivity: 'base' }),
    );
  }

  private refreshDescriptionLength(): void {
    const plain = readNgxEditorPlainText(this.editor, this.form.controls.description.value);
    this.descriptionLength.set(plain.length);
  }

  private buildValidationMessage(): string {
    const controls = this.form.controls;
    if (controls.title.errors?.['required']) {
      return 'El título es obligatorio.';
    }
    if (controls.title.errors?.['maxlength']) {
      return `El título no puede superar ${TASK_TITLE_MAX} caracteres.`;
    }
    if (controls.description.errors?.['maxlength']) {
      return `La descripción no puede superar ${TASK_DESCRIPTION_MAX} caracteres.`;
    }
    return 'Revise los campos del formulario.';
  }
}
