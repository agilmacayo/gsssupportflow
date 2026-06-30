import {
  ChangeDetectionStrategy,
  Component,
  effect,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  FileUploadComponent,
  PendingUploadFile,
} from '../../../shared/components/file-upload/file-upload.component';
import { EmojiPickerComponent } from '../../../shared/components/emoji-picker/emoji-picker.component';
import { SecureApiImageComponent } from '../../../shared/components/secure-api-image/secure-api-image.component';
import { TaskComment, TaskCommentAttachment } from '../../../core/models/project.models';
import { formatDateTimeEs } from '../../../shared/utils/display-labels';
import { isImageAttachmentType } from '../../../shared/utils/attachment-preview.util';
import {
  ProjectTaskCommentAccessContext,
  canDeleteTaskComment,
  canEditTaskComment,
  isTaskCommentEdited,
} from '../../../shared/utils/project-task-comment-access.util';
import { insertTextInTextarea } from '../../../shared/utils/emoji-insert.util';
import {
  resolveTicketCommentDisplayHtml,
  shouldShowTicketCommentBody,
} from '../../../shared/utils/ticket-comment-normalize.util';
import { htmlToPlainText } from '../../../shared/utils/ticket-comment-tree.util';
import { plainTextFromHtml } from '../../tickets/ticket-form/ticket-form.validators';

@Component({
  selector: 'app-project-task-comment-item',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    ProjectTaskCommentItemComponent,
    EmojiPickerComponent,
    FileUploadComponent,
    SecureApiImageComponent,
  ],
  templateUrl: './project-task-comment-item.component.html',
  styleUrl: './project-task-comment-item.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectTaskCommentItemComponent {
  readonly comment = input.required<TaskComment>();
  readonly depth = input(0);
  readonly canReply = input(false);
  readonly accessContext = input.required<ProjectTaskCommentAccessContext>();
  readonly activeReplyId = input<number | null>(null);
  readonly activeEditId = input<number | null>(null);
  readonly savingReply = input(false);
  readonly savingEdit = input(false);
  readonly deletingId = input<number | null>(null);

  readonly replyClick = output<TaskComment>();
  readonly cancelReply = output<void>();
  readonly submitReply = output<{ parent: TaskComment; content: string; files: File[] }>();
  readonly editClick = output<TaskComment>();
  readonly cancelEdit = output<void>();
  readonly submitEdit = output<{
    comment: TaskComment;
    content: string;
    files: File[];
    removeAttachmentIds: number[];
  }>();
  readonly deleteClick = output<TaskComment>();
  readonly viewAttachments = output<{ attachments: TaskCommentAttachment[]; index: number }>();

  readonly replyControl = new FormControl('');
  readonly editControl = new FormControl('');
  readonly pendingReplyFiles = signal<PendingUploadFile[]>([]);
  readonly pendingEditFiles = signal<PendingUploadFile[]>([]);
  readonly removeAttachmentIds = signal<number[]>([]);
  private readonly replyFileUpload = viewChild('replyFileUpload', { read: FileUploadComponent });
  private readonly editFileUpload = viewChild('editFileUpload', { read: FileUploadComponent });
  readonly formatDateTime = formatDateTimeEs;

  constructor() {
    effect(() => {
      if (this.isEditOpen()) {
        this.editControl.setValue(htmlToPlainText(this.comment().content));
      }
    });
  }

  isDeleted(): boolean {
    return this.comment().isDeleted === true;
  }

  isEdited(): boolean {
    return isTaskCommentEdited(this.comment());
  }

  isReplyOpen(): boolean {
    return this.activeReplyId() === this.comment().id;
  }

  isEditOpen(): boolean {
    return this.activeEditId() === this.comment().id;
  }

  isDeleting(): boolean {
    return this.deletingId() === this.comment().id;
  }

  showCommentBody(): boolean {
    return shouldShowTicketCommentBody(this.comment().content, this.isDeleted());
  }

  commentBodyHtml(): string {
    return resolveTicketCommentDisplayHtml(this.comment().content, this.isDeleted());
  }

  showReplyAction(): boolean {
    return this.canReply() && !this.isDeleted() && !this.isEditOpen();
  }

  showModifyActions(): boolean {
    return !this.isDeleted() && !this.isReplyOpen() && !this.isEditOpen();
  }

  canEditThis(): boolean {
    return canEditTaskComment(this.comment(), this.accessContext());
  }

  canDeleteThis(): boolean {
    return canDeleteTaskComment(this.comment(), this.accessContext());
  }

  isImage(file: TaskCommentAttachment): boolean {
    return isImageAttachmentType(file.contentType, file.fileName);
  }

  formatSize(bytes: number): string {
    if (bytes < 1024) {
      return `${bytes} B`;
    }
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  onReplyClick(): void {
    this.replyControl.reset('');
    this.clearReplyFiles();
    this.replyClick.emit(this.comment());
  }

  onCancelReply(): void {
    this.clearReplyFiles();
    this.cancelReply.emit();
  }

  onReplyFilesChanged(files: PendingUploadFile[]): void {
    this.pendingReplyFiles.set(files);
  }

  canSubmitReply(): boolean {
    const raw = this.replyControl.value ?? '';
    return !!plainTextFromHtml(raw) || this.pendingReplyFiles().length > 0;
  }

  onSubmitReply(): void {
    const raw = this.replyControl.value ?? '';
    const files = this.pendingReplyFiles().map((f) => f.file);
    if (!plainTextFromHtml(raw) && !files.length) {
      return;
    }
    this.submitReply.emit({ parent: this.comment(), content: raw.trim(), files });
    this.clearReplyFiles();
  }

  onEditClick(): void {
    this.editControl.setValue(htmlToPlainText(this.comment().content));
    this.removeAttachmentIds.set([]);
    this.clearEditFiles();
    this.editClick.emit(this.comment());
  }

  onCancelEdit(): void {
    this.removeAttachmentIds.set([]);
    this.clearEditFiles();
    this.cancelEdit.emit();
  }

  onEditFilesChanged(files: PendingUploadFile[]): void {
    this.pendingEditFiles.set(files);
  }

  editVisibleAttachments(): TaskCommentAttachment[] {
    const removed = new Set(this.removeAttachmentIds());
    return (this.comment().attachments ?? []).filter((a) => !removed.has(a.id));
  }

  onRemoveExistingAttachment(attachmentId: number): void {
    this.removeAttachmentIds.update((ids) =>
      ids.includes(attachmentId) ? ids : [...ids, attachmentId],
    );
  }

  canSubmitEdit(): boolean {
    const raw = this.editControl.value ?? '';
    const hasText = !!plainTextFromHtml(raw);
    const hasNewFiles = this.pendingEditFiles().length > 0;
    const hasAttachments = this.editVisibleAttachments().length > 0;
    return hasText || hasNewFiles || hasAttachments;
  }

  onSubmitEdit(): void {
    const raw = this.editControl.value ?? '';
    const files = this.pendingEditFiles().map((f) => f.file);
    const removeAttachmentIds = [...this.removeAttachmentIds()];
    if (!this.canSubmitEdit()) {
      return;
    }
    this.submitEdit.emit({
      comment: this.comment(),
      content: raw.trim(),
      files,
      removeAttachmentIds,
    });
    this.removeAttachmentIds.set([]);
    this.clearEditFiles();
  }

  private clearReplyFiles(): void {
    this.pendingReplyFiles.set([]);
    this.replyFileUpload()?.clear();
  }

  private clearEditFiles(): void {
    this.pendingEditFiles.set([]);
    this.editFileUpload()?.clear();
  }

  onDeleteClick(): void {
    this.deleteClick.emit(this.comment());
  }

  onViewAttachments(index: number): void {
    const list = this.comment().attachments ?? [];
    if (list.length) {
      this.viewAttachments.emit({ attachments: list, index });
    }
  }

  onReplyEmoji(emoji: string): void {
    const textarea = document.getElementById(
      `task-reply-${this.comment().id}`,
    ) as HTMLTextAreaElement | null;
    insertTextInTextarea(textarea, this.replyControl, emoji);
  }

  onEditEmoji(emoji: string): void {
    const textarea = document.getElementById(
      `task-edit-${this.comment().id}`,
    ) as HTMLTextAreaElement | null;
    insertTextInTextarea(textarea, this.editControl, emoji);
  }
}
