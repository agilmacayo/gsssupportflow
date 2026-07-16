import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { Editor, NgxEditorComponent, NgxEditorMenuComponent, Toolbar } from 'ngx-editor';
import { catchError, forkJoin, of, switchMap, throwError } from 'rxjs';
import {
  FileUploadComponent,
  PendingUploadFile,
} from '../../../shared/components/file-upload/file-upload.component';
import { TokenService } from '../../../core/auth/token.service';
import { SessionService } from '../../../core/auth/session.service';
import { EmojiPickerComponent } from '../../../shared/components/emoji-picker/emoji-picker.component';
import { SecureApiImageComponent } from '../../../shared/components/secure-api-image/secure-api-image.component';
import { TaskAttachment, TaskComment, TaskCommentAttachment, TaskItem, SubTask } from '../../../core/models/project.models';
import { ProjectTaskCommentItemComponent } from '../project-task-comment-item/project-task-comment-item.component';
import { AttachmentViewerService } from '../../../shared/services/attachment-viewer.service';
import {
  AttachmentViewerFile,
  isImageAttachmentType,
} from '../../../shared/utils/attachment-preview.util';
import { ProjectTaskCommentAccessContext } from '../../../shared/utils/project-task-comment-access.util';
import { getApiErrorMessage } from '../../../core/utils/api-error-message';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { ProjectService } from '../../../core/services/project.service';
import { insertEmojiInNgxEditor } from '../../../shared/utils/emoji-insert.util';
import { contentToCommentHtml, countTicketComments } from '../../../shared/utils/ticket-comment-tree.util';
import { formatDateEs, formatDateTimeEs } from '../../../shared/utils/display-labels';
import { plainTextFromHtml } from '../../tickets/ticket-form/ticket-form.validators';
export interface ProjectTaskDetailData {
  taskId: number;
  projectId: number;
  boardColumnId: number;
  columnName: string;
  canManageTask: boolean;
  canCompleteSubTasks: boolean;
  canComment: boolean;
  onTaskUpdated?: (task: TaskItem) => void;
}

@Component({
  selector: 'app-project-task-detail',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    NgxEditorComponent,
    NgxEditorMenuComponent,
    EmojiPickerComponent,
    FileUploadComponent,
    ProjectTaskCommentItemComponent,
    SecureApiImageComponent,
  ],
  templateUrl: './project-task-detail.component.html',
  styleUrl: './project-task-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectTaskDetailComponent implements OnInit, OnDestroy {
  private readonly projectService = inject(ProjectService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly dialog = inject(MatDialog);
  private readonly attachmentViewer = inject(AttachmentViewerService);
  private readonly tokenService = inject(TokenService);
  private readonly sessionService = inject(SessionService);
  readonly dialogRef = inject(MatDialogRef<ProjectTaskDetailComponent>, { optional: true });
  readonly data = inject<ProjectTaskDetailData>(MAT_DIALOG_DATA);

  readonly task = signal<TaskItem | null>(null);
  readonly comments = signal<TaskComment[]>([]);
  readonly loading = signal(true);
  readonly savingComment = signal(false);
  readonly newSubTaskTitle = new FormControl('');
  readonly editingSubTaskId = signal<number | null>(null);
  readonly editingSubTaskTitle = new FormControl('', { nonNullable: true });
  readonly savingSubTaskId = signal<number | null>(null);
  readonly commentControl = new FormControl('', { nonNullable: true });
  readonly replyingTo = signal<TaskComment | null>(null);
  readonly editingComment = signal<TaskComment | null>(null);
  readonly deletingCommentId = signal<number | null>(null);
  readonly savingEdit = signal(false);
  readonly pendingCommentFiles = signal<PendingUploadFile[]>([]);
  private readonly commentFileUpload = viewChild(FileUploadComponent);
  private readonly subTaskEditInput = viewChild<ElementRef<HTMLInputElement>>('subTaskEditInput');

  readonly subTaskTitleMax = 200;

  readonly commentAccessContext = computed((): ProjectTaskCommentAccessContext => ({
    currentUserId: this.tokenService.getUserId() ?? this.sessionService.currentUser()?.id ?? null,
    canModifyProject: this.canManageTask(),
    isMasterAdmin: this.sessionService.isMasterAdmin(),
    isTechnician: this.sessionService.isTechnician(),
  }));

  readonly formatDate = formatDateEs;
  readonly formatDateTime = formatDateTimeEs;

  editor!: Editor;
  toolbar: Toolbar = [
    ['bold', 'italic'],
    ['ordered_list', 'bullet_list'],
    ['link'],
  ];

  ngOnInit(): void {
    this.editor = new Editor();
    this.load();
  }

  ngOnDestroy(): void {
    this.editor?.destroy();
  }

  hasDescription(): boolean {
    return !!plainTextFromHtml(this.task()?.description);
  }

  commentCount(): number {
    return countTicketComments(this.comments() as Parameters<typeof countTicketComments>[0]);
  }

  hasCommentBody(html: string): boolean {
    return !!plainTextFromHtml(html);
  }

  isPlaceholderComment(content: string): boolean {
    const text = plainTextFromHtml(content).trim().toLowerCase();
    return text === '(archivos adjuntos)' || text === 'archivos adjuntos';
  }

  subTaskProgress(): string {
    const list = this.task()?.subTasks ?? [];
    if (!list.length) {
      return '0/0';
    }
    const done = list.filter((s) => s.isCompleted).length;
    return `${done}/${list.length}`;
  }

  canManageTask(): boolean {
    return this.data.canManageTask;
  }

  canCompleteSubTasks(): boolean {
    return this.data.canCompleteSubTasks;
  }

  canComment(): boolean {
    return this.data.canComment;
  }

  async deleteTask(): Promise<void> {
    const t = this.task();
    if (!t || !this.canManageTask()) {
      return;
    }
    const ok = await this.confirmDialog.confirm(
      'Eliminar tarea',
      '¿Confirma que desea eliminar esta tarea y sus subtareas y comentarios?',
    );
    if (!ok) {
      return;
    }
    this.projectService.deleteTask(t.id).subscribe({
      next: () => {
        this.confirmDialog.success('Tarea eliminada');
        this.dialogRef?.close(true);
      },
      error: (err: Error) => this.confirmDialog.error(err.message || 'No se pudo eliminar la tarea'),
    });
  }

  addSubTask(): void {
    this.commitPendingSubTaskEdit();
    const t = this.task();
    const title = (this.newSubTaskTitle.value ?? '').trim();
    if (!t || !this.canManageTask()) {
      return;
    }
    if (!title) {
      void this.confirmDialog.error('El título de la subtarea es obligatorio.');
      return;
    }
    this.projectService.createSubTask(t.id, title).subscribe({
      next: () => {
        this.newSubTaskTitle.reset('');
        this.load();
      },
      error: (err: Error) => this.confirmDialog.error(err.message || 'No se pudo agregar la subtarea'),
    });
  }

  toggleSubTask(subTaskId: number, title: string, event: Event): void {
    if (!this.canCompleteSubTasks()) {
      return;
    }
    const completed = (event.target as HTMLInputElement).checked;
    this.projectService.updateSubTask(subTaskId, title, completed).subscribe({
      next: () => this.load(),
      error: (err: Error) => this.confirmDialog.error(err.message || 'No se pudo actualizar la subtarea'),
    });
  }

  isEditingSubTask(subTaskId: number): boolean {
    return this.editingSubTaskId() === subTaskId;
  }

  startEditSubTask(subTask: SubTask): void {
    if (!this.canManageTask()) {
      return;
    }
    const currentEditId = this.editingSubTaskId();
    if (currentEditId != null && currentEditId !== subTask.id) {
      const current = this.task()?.subTasks?.find((s) => s.id === currentEditId);
      if (current) {
        this.saveSubTaskEdit(current);
      }
    }
    this.editingSubTaskId.set(subTask.id);
    this.editingSubTaskTitle.setValue(subTask.title);
    queueMicrotask(() => this.subTaskEditInput()?.nativeElement.focus());
  }

  cancelSubTaskEdit(): void {
    this.editingSubTaskId.set(null);
    this.editingSubTaskTitle.reset('');
  }

  saveSubTaskEdit(subTask: SubTask, requireTitle = false): void {
    if (!this.canManageTask() || this.savingSubTaskId() != null) {
      return;
    }
    if (this.editingSubTaskId() !== subTask.id) {
      return;
    }
    const title = (this.editingSubTaskTitle.value ?? '').trim();
    if (!title) {
      if (requireTitle) {
        void this.confirmDialog.error('El título de la subtarea es obligatorio.');
      } else {
        this.cancelSubTaskEdit();
      }
      return;
    }
    if (title === subTask.title) {
      this.cancelSubTaskEdit();
      return;
    }
    this.savingSubTaskId.set(subTask.id);
    this.projectService.updateSubTask(subTask.id, title, subTask.isCompleted).subscribe({
      next: () => {
        this.savingSubTaskId.set(null);
        this.cancelSubTaskEdit();
        this.load();
      },
      error: (err: Error) => {
        this.savingSubTaskId.set(null);
        this.confirmDialog.error(err.message || 'No se pudo actualizar la subtarea');
      },
    });
  }

  onSubTaskTitleKeydown(event: KeyboardEvent, subTask: SubTask): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      this.saveSubTaskEdit(subTask, true);
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      this.cancelSubTaskEdit();
    }
  }

  onSubTaskEditBlur(subTask: SubTask): void {
    queueMicrotask(() => this.saveSubTaskEdit(subTask));
  }

  private commitPendingSubTaskEdit(): void {
    const editId = this.editingSubTaskId();
    if (editId == null) {
      return;
    }
    const current = this.task()?.subTasks?.find((s) => s.id === editId);
    if (current) {
      this.saveSubTaskEdit(current);
    } else {
      this.cancelSubTaskEdit();
    }
  }

  async deleteSubTask(subTask: SubTask): Promise<void> {
    if (!this.canManageTask()) {
      return;
    }
    const ok = await this.confirmDialog.confirm(
      'Eliminar subtarea',
      `¿Confirma que desea eliminar la subtarea "${subTask.title}"?`,
    );
    if (!ok) {
      return;
    }
    this.projectService.deleteSubTask(subTask.id).subscribe({
      next: () => this.load(),
      error: (err: Error) => this.confirmDialog.error(err.message || 'No se pudo eliminar la subtarea'),
    });
  }

  onReplyClick(comment: TaskComment): void {
    this.editingComment.set(null);
    this.replyingTo.set(comment);
  }

  cancelReply(): void {
    this.replyingTo.set(null);
  }

  onEditClick(comment: TaskComment): void {
    this.replyingTo.set(null);
    this.editingComment.set(comment);
  }

  cancelEdit(): void {
    this.editingComment.set(null);
  }

  submitEdit(payload: {
    comment: TaskComment;
    content: string;
    files: File[];
    removeAttachmentIds: number[];
  }): void {
    const t = this.task();
    if (!t) {
      return;
    }
    const remainingAttachments = (payload.comment.attachments ?? []).filter(
      (a) => !payload.removeAttachmentIds.includes(a.id),
    );
    const content = this.prepareEditCommentContent(
      payload.content,
      payload.comment.content,
      payload.files.length > 0,
      remainingAttachments.length > 0,
    );
    if (!content) {
      return;
    }
    this.savingEdit.set(true);
    this.projectService
      .updateTaskComment(t.id, payload.comment.id, { content })
      .pipe(
        switchMap(() => {
          if (!payload.removeAttachmentIds.length) {
            return of(null);
          }
          return forkJoin(
            payload.removeAttachmentIds.map((attachmentId) =>
              this.projectService.deleteTaskCommentAttachment(
                t.id,
                payload.comment.id,
                attachmentId,
              ),
            ),
          );
        }),
        switchMap(() => {
          if (!payload.files.length) {
            return of(null);
          }
          return this.projectService.uploadTaskCommentAttachments(
            t.id,
            payload.comment.id,
            payload.files,
          );
        }),
        catchError((err) =>
          throwError(() => new Error(getApiErrorMessage(err, 'No se pudo editar el comentario'))),
        ),
      )
      .subscribe({
        next: () => {
          this.editingComment.set(null);
          this.savingEdit.set(false);
          this.refreshAfterComment(t.id);
        },
        error: (err: Error) => {
          this.savingEdit.set(false);
          this.refreshAfterComment(t.id);
          void this.confirmDialog.error(err.message || 'No se pudo editar el comentario');
        },
      });
  }

  async deleteComment(comment: TaskComment): Promise<void> {
    const t = this.task();
    if (!t || this.deletingCommentId()) {
      return;
    }
    const ok = await this.confirmDialog.confirm(
      'Eliminar comentario',
      '¿Confirma que desea eliminar este comentario? Si tiene respuestas, también se eliminarán.',
    );
    if (!ok) {
      return;
    }
    this.deletingCommentId.set(comment.id);
    this.projectService.deleteTaskComment(t.id, comment.id).subscribe({
      next: () => {
        if (this.replyingTo()?.id === comment.id) {
          this.replyingTo.set(null);
        }
        if (this.editingComment()?.id === comment.id) {
          this.editingComment.set(null);
        }
        this.deletingCommentId.set(null);
        this.refreshAfterComment(t.id);
      },
      error: (err: unknown) => {
        this.deletingCommentId.set(null);
        void this.confirmDialog.error(getApiErrorMessage(err, 'No se pudo eliminar el comentario'));
      },
    });
  }

  onCommentFilesChanged(files: PendingUploadFile[]): void {
    this.pendingCommentFiles.set(files);
  }

  addComment(): void {
    const t = this.task();
    const raw = (this.commentControl.value ?? '').trim();
    const hasFiles = this.pendingCommentFiles().length > 0;
    const content = this.prepareCommentContent(raw, hasFiles);
    if (!t || !content || !this.canComment()) {
      return;
    }
    this.persistComment({ content }, false, this.pendingCommentFiles());
  }

  submitReply(payload: { parent: TaskComment; content: string; files: File[] }): void {
    const t = this.task();
    const hasFiles = payload.files.length > 0;
    const content = this.prepareCommentContent(contentToCommentHtml(payload.content), hasFiles);
    if (!t || !content || !this.canComment()) {
      return;
    }
    this.persistComment(
      { content, parentCommentId: payload.parent.id },
      true,
      payload.files.map((file) => ({ file, name: file.name, sizeLabel: '' })),
    );
  }

  onCommentEmoji(emoji: string): void {
    insertEmojiInNgxEditor(this.editor, emoji);
  }

  isImageAttachment(file: TaskAttachment): boolean {
    return isImageAttachmentType(file.contentType, file.fileName);
  }

  openTaskAttachments(index = 0): void {
    const files = this.task()?.attachments ?? [];
    this.openAttachments(files, index);
  }

  openCommentAttachments(attachments: TaskCommentAttachment[], index = 0): void {
    this.openAttachments(attachments, index);
  }

  private openAttachments(
    files: Array<TaskAttachment | TaskCommentAttachment>,
    index: number,
  ): void {
    if (!files.length) {
      return;
    }
    const viewerFiles: AttachmentViewerFile[] = files.map((f) => ({
      fileName: f.fileName,
      contentType: f.contentType,
      fileSize: f.fileSize,
      previewUrl: f.previewUrl,
      downloadUrl: f.downloadUrl,
    }));
    this.attachmentViewer.open(viewerFiles, index);
  }

  formatAttachmentSize(bytes: number): string {
    if (bytes < 1024) {
      return `${bytes} B`;
    }
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  private prepareCommentContent(rawHtml: string, hasFiles: boolean): string | null {
    if (this.hasCommentBody(rawHtml)) {
      return contentToCommentHtml(rawHtml);
    }
    if (hasFiles) {
      return contentToCommentHtml('(archivos adjuntos)');
    }
    return null;
  }

  private prepareEditCommentContent(
    rawPlain: string,
    originalHtml: string,
    hasNewFiles: boolean,
    hasRemainingAttachments: boolean,
  ): string | null {
    const html = contentToCommentHtml(rawPlain);
    if (this.hasCommentBody(html)) {
      return html;
    }
    if (hasNewFiles || hasRemainingAttachments) {
      return contentToCommentHtml('(archivos adjuntos)');
    }
    if (this.hasCommentBody(originalHtml)) {
      return originalHtml;
    }
    return null;
  }

  private persistComment(
    dto: { content: string; parentCommentId?: number },
    isReply = false,
    files: PendingUploadFile[] = [],
  ): void {
    const t = this.task();
    if (!t) {
      return;
    }
    this.savingComment.set(true);
    this.projectService
      .addTaskComment(t.id, dto)
      .pipe(
        switchMap((comment) => {
          if (!files.length) {
            return of(comment);
          }
          if (!comment.id) {
            throw new Error('No se recibió el identificador del comentario creado.');
          }
          return this.projectService
            .uploadTaskCommentAttachments(t.id, comment.id, files.map((f) => f.file))
            .pipe(
              switchMap(() => of(comment)),
              catchError((uploadErr) =>
                throwError(
                  () =>
                    new Error(
                      `El comentario se publicó, pero no se pudieron subir los archivos: ${getApiErrorMessage(uploadErr)}`,
                    ),
                ),
              ),
            );
        }),
      )
      .subscribe({
        next: () => {
          if (isReply) {
            this.replyingTo.set(null);
            this.editingComment.set(null);
          } else {
            this.commentControl.reset('');
            this.pendingCommentFiles.set([]);
            this.commentFileUpload()?.clear();
          }
          this.savingComment.set(false);
          this.refreshAfterComment(t.id);
          void this.confirmDialog.success(
            files.length ? 'Comentario y archivos guardados' : 'Comentario publicado',
          );
        },
        error: (err: unknown) => {
          this.savingComment.set(false);
          this.refreshAfterComment(t.id);
          void this.confirmDialog.error(getApiErrorMessage(err, 'No se pudo publicar el comentario'));
        },
      });
  }

  private load(): void {
    this.loading.set(true);
    this.projectService.getTaskById(this.data.taskId).subscribe({
      next: (task) => {
        this.task.set(task);
        this.loadComments(task.id);
        this.loading.set(false);
        this.syncTaskOnBoard(task);
      },
      error: (err: Error) => {
        this.loading.set(false);
        this.confirmDialog.error(err.message || 'No se pudo cargar la tarea');
      },
    });
  }

  private refreshAfterComment(taskId: number): void {
    this.loadComments(taskId);
    this.projectService.getTaskById(taskId).subscribe({
      next: (task) => {
        this.task.set(task);
        this.syncTaskOnBoard(task);
      },
    });
  }

  private syncTaskOnBoard(task: TaskItem): void {
    this.data.onTaskUpdated?.(task);
  }

  private loadComments(taskId: number): void {
    this.projectService.getTaskComments(taskId).subscribe({
      next: (list) => this.comments.set(list),
      error: () => this.comments.set([]),
    });
  }

}
