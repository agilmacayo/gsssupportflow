import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnDestroy,
  OnInit,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatDialogModule } from '@angular/material/dialog';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Editor, NgxEditorComponent, NgxEditorMenuComponent, Toolbar } from 'ngx-editor';
import { catchError, forkJoin, of, switchMap, throwError } from 'rxjs';
import {
  FileUploadComponent,
  PendingUploadFile,
} from '../../../shared/components/file-upload/file-upload.component';
import { EmojiPickerComponent } from '../../../shared/components/emoji-picker/emoji-picker.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { AttachmentViewerService } from '../../../shared/services/attachment-viewer.service';
import { insertEmojiInNgxEditor } from '../../../shared/utils/emoji-insert.util';
import {
  AttachmentViewerFile,
  formatAttachmentBytes,
  isImageAttachmentType,
} from '../../../shared/utils/attachment-preview.util';
import { getApiErrorMessage } from '../../../core/utils/api-error-message';
import {
  TICKET_COMMENT_ATTACHMENTS_PLACEHOLDER,
  isTicketCommentPlaceholderContent,
} from '../../../shared/utils/ticket-comment-normalize.util';
import { HasPermissionDirective } from '../../../shared/directives/has-permission.directive';
import { TicketStatusCode } from '../../../core/models/enums';
import { formatDateTimeEs, ticketPriorityBadgeClass } from '../../../shared/utils/display-labels';
import {
  Ticket,
  TicketAttachment,
  TicketComment,
  TicketCommentAttachment,
  TicketHistory,
} from '../../../core/models/ticket.models';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { TicketCreateModalService } from '../../../core/services/ticket-create-modal.service';
import { TicketService } from '../../../core/services/ticket.service';
import { User } from '../../../core/models/user.models';
import { UserService } from '../../../core/services/user.service';
import { PermissionService } from '../../../core/services/permission.service';
import { SessionService } from '../../../core/auth/session.service';
import { TokenService } from '../../../core/auth/token.service';
import {
  canCloseTicket,
  canEndUserEditTicket,
  ticketAssignedUserId,
  ticketCreatedByUserId,
  ticketIsClosed,
  toUserId,
} from '../../../shared/utils/ticket-access';
import { plainTextFromHtml } from '../ticket-form/ticket-form.validators';
import { TicketCommentItemComponent } from '../ticket-comment-item/ticket-comment-item.component';
import { SecureApiImageComponent } from '../../../shared/components/secure-api-image/secure-api-image.component';
import { TicketCommentAccessContext } from '../../../shared/utils/ticket-comment-access.util';
import {
  enrichTicketHistoryList,
  normalizeTicketHistoryList,
} from '../../../shared/utils/ticket-history-display.util';
import {
  contentToCommentHtml,
  countTicketComments,
  normalizeTicketComments,
} from '../../../shared/utils/ticket-comment-tree.util';
import { canUserDeleteTicket } from '../../../shared/utils/ticket-delete.util';
import {
  isTicketInternalId,
  isTicketPublicId,
  isTicketRouteRef,
  ticketApiRef,
  ticketDetailPath,
  ticketPublicIdFromApi,
} from '../../../shared/utils/ticket-route.util';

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
    TicketCommentItemComponent,
    SecureApiImageComponent,
    EmojiPickerComponent,
    FileUploadComponent,
    MatDialogModule,
  ],
  templateUrl: './ticket-detail.component.html',
  styleUrl: './ticket-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TicketDetailComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly ticketService = inject(TicketService);
  private readonly ticketModal = inject(TicketCreateModalService);
  private readonly userService = inject(UserService);
  private readonly permissionService = inject(PermissionService);
  readonly sessionService = inject(SessionService);
  private readonly tokenService = inject(TokenService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly attachmentViewer = inject(AttachmentViewerService);

  readonly ticket = signal<Ticket | null>(null);
  readonly comments = signal<TicketComment[]>([]);
  readonly attachments = signal<TicketAttachment[]>([]);
  readonly history = signal<TicketHistory[]>([]);
  readonly assignableUsers = signal<User[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal('');
  readonly savingComment = signal(false);
  readonly savingReply = signal(false);
  readonly savingEdit = signal(false);
  readonly deletingCommentId = signal<number | null>(null);
  readonly replyingTo = signal<TicketComment | null>(null);
  readonly editingComment = signal<TicketComment | null>(null);
  readonly assigning = signal(false);
  readonly pendingCommentFiles = signal<PendingUploadFile[]>([]);
  private readonly commentFileUpload = viewChild('commentFileUpload', { read: FileUploadComponent });

  readonly commentControl = new FormControl('');
  readonly assignedUserControl = new FormControl<number | null>(null);
  readonly TicketStatusCode = TicketStatusCode;
  editor!: Editor;
  toolbar: Toolbar = [
    ['bold', 'italic'],
    ['ordered_list', 'bullet_list'],
    ['link'],
  ];

  readonly formatDateTime = formatDateTimeEs;
  readonly priorityClass = ticketPriorityBadgeClass;
  readonly formatAttachmentSize = formatAttachmentBytes;
  readonly canAddComment = computed(() => {
    if (!this.permissionService.hasPermission('Tickets.Comment')) {
      return false;
    }
    const t = this.ticket();
    if (!t || ticketIsClosed(t.status)) {
      return false;
    }
    return this.userCanInteractWithTicket(t);
  });

  /** Ticket accesible pero falta Tickets.Comment en login (aviso en UI). */
  readonly commentCount = computed(() => countTicketComments(this.comments()));

  readonly historyViews = computed(() => enrichTicketHistoryList(this.history(), this.comments()));

  readonly commentAccessContext = computed((): TicketCommentAccessContext => {
    const t = this.ticket();
    const userId =
      toUserId(this.sessionService.currentUser()?.id) ?? this.tokenService.getUserId();
    return {
      currentUserId: userId,
      ticketClosed: !t || ticketIsClosed(t.status),
      canInteractWithTicket: t ? this.userCanInteractWithTicket(t) : false,
      hasCommentPermission: this.permissionService.hasPermission('Tickets.Comment'),
      canManageAnyComment:
        this.sessionService.isMasterAdmin() ||
        this.permissionService.hasPermission('Tickets.CommentManage'),
    };
  });

  readonly missingCommentPermission = computed(() => {
    const t = this.ticket();
    if (!t || ticketIsClosed(t.status)) {
      return false;
    }
    return this.userCanInteractWithTicket(t) && !this.permissionService.hasPermission('Tickets.Comment');
  });

  readonly canDeleteTicket = computed(() => {
    const t = this.ticket();
    if (!t) {
      return false;
    }
    const userId =
      toUserId(this.sessionService.currentUser()?.id) ?? this.tokenService.getUserId();
    return canUserDeleteTicket(t, userId, this.permissionService.hasPermission('Tickets.Delete'));
  });

  readonly canCloseTicketAction = computed(() => {
    const t = this.ticket();
    if (!t || !this.permissionService.hasPermission('Tickets.Close')) {
      return false;
    }
    return canCloseTicket(t);
  });

  readonly canEditTicket = computed(() => {
    const t = this.ticket();
    if (!t) {
      return false;
    }
    if (this.permissionService.hasPermission('Tickets.Edit')) {
      return true;
    }
    const userId =
      toUserId(this.sessionService.currentUser()?.id) ?? this.tokenService.getUserId();
    return canEndUserEditTicket(t, userId);
  });

  ngOnInit(): void {
    this.syncPermissionsFromSession();
    this.editor = new Editor();
    const ref = this.route.snapshot.paramMap.get('ticketRef')?.trim() ?? '';
    this.loadTicketRef(ref);
    if (this.permissionService.hasPermission('Tickets.Assign')) {
      this.loadAssignableUsers();
    }

    this.ticketModal.ticketSaved$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((saved) => {
        const current = this.ticket();
        if (!current) {
          return;
        }
        if (saved.id === current.id || ticketApiRef(saved) === ticketApiRef(current)) {
          this.loadTicketRef(ticketApiRef(current));
        }
      });
  }

  openEditModal(): void {
    const t = this.ticket();
    if (!t || !this.canEditTicket()) {
      return;
    }
    this.ticketModal.openEdit(ticketApiRef(t));
  }

  ngOnDestroy(): void {
    this.editor?.destroy();
  }

  onRootCommentEmoji(emoji: string): void {
    insertEmojiInNgxEditor(this.editor, emoji);
  }

  private loadTicketRef(ref: string): void {
    if (!isTicketRouteRef(ref)) {
      this.loadError.set('Enlace de ticket no válido.');
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    this.loadError.set('');
    this.ticketService.getByRef(ref).subscribe({
      next: (t) => {
        this.applyTicket(t);
        this.canonicalizeUrlIfNeeded(t);
        this.loadCommentsAndHistory(ticketApiRef(t));
      },
      error: () => {
        if (isTicketPublicId(ref)) {
          this.loadFromMyTickets(ref);
          return;
        }
        if (isTicketInternalId(ref)) {
          this.loadFromMyTicketsByInternalId(Number(ref));
          return;
        }
        this.loadError.set('No se pudo cargar el detalle del ticket.');
        this.loading.set(false);
      },
    });
  }

  private canonicalizeUrlIfNeeded(t: Ticket): void {
    const publicId = ticketPublicIdFromApi(t.publicId);
    if (!isTicketPublicId(publicId)) {
      return;
    }
    const current = this.route.snapshot.paramMap.get('ticketRef')?.trim().toLowerCase() ?? '';
    if (current !== publicId) {
      void this.router.navigate(ticketDetailPath(t), { replaceUrl: true });
    }
  }

  private loadFromMyTickets(ref: string): void {
    const userId =
      toUserId(this.sessionService.currentUser()?.id) ?? this.tokenService.getUserId();
    if (!userId) {
      this.loadError.set('No se pudo cargar el detalle del ticket.');
      this.loading.set(false);
      return;
    }

    const request$ = this.sessionService.isEndUser()
      ? this.ticketService.getByCreator(userId)
      : this.ticketService.getMyTickets();

    request$.subscribe({
      next: (list) => {
        const normalizedRef = ticketPublicIdFromApi(ref);
        let found = list.find((t) => {
          if (!this.userCanInteractWithTicket(t)) {
            return false;
          }
          return ticketPublicIdFromApi(t.publicId) === normalizedRef;
        });
        if (!found && this.sessionService.isEndUser()) {
          this.ticketService.getByCreatorHistory(userId).subscribe({
            next: (history) => {
              const fromHistory = history.find(
                (t) =>
                  this.userCanInteractWithTicket(t) &&
                  ticketPublicIdFromApi(t.publicId) === normalizedRef,
              );
              if (fromHistory) {
                this.applyTicket(fromHistory);
                this.canonicalizeUrlIfNeeded(fromHistory);
                this.loadCommentsAndHistory(ticketApiRef(fromHistory));
              } else {
                this.loadError.set(
                  'No se pudo cargar el detalle del ticket o no tiene permiso para verlo.',
                );
                this.loading.set(false);
              }
            },
            error: () => {
              this.loadError.set('No se pudo cargar el detalle del ticket.');
              this.loading.set(false);
            },
          });
          return;
        }
        if (!found) {
          this.loadError.set('No se pudo cargar el detalle del ticket o no tiene permiso para verlo.');
          this.loading.set(false);
          return;
        }
        this.applyTicket(found);
        this.canonicalizeUrlIfNeeded(found);
        this.loadCommentsAndHistory(ticketApiRef(found));
      },
      error: () => {
        this.loadError.set('No se pudo cargar el detalle del ticket.');
        this.loading.set(false);
      },
    });
  }

  private loadFromMyTicketsByInternalId(id: number): void {
    const userId =
      toUserId(this.sessionService.currentUser()?.id) ?? this.tokenService.getUserId();
    if (!userId) {
      this.loadError.set('No se pudo cargar el detalle del ticket.');
      this.loading.set(false);
      return;
    }

    const request$ = this.sessionService.isEndUser()
      ? this.ticketService.getByCreator(userId)
      : this.ticketService.getMyTickets();

    request$.subscribe({
      next: (list) => {
        let found = list.find((t) => t.id === id && this.userCanInteractWithTicket(t));
        if (!found && this.sessionService.isEndUser()) {
          this.ticketService.getByCreatorHistory(userId).subscribe({
            next: (history) => {
              const fromHistory = history.find(
                (t) => t.id === id && this.userCanInteractWithTicket(t),
              );
              if (fromHistory) {
                this.applyTicket(fromHistory);
                this.canonicalizeUrlIfNeeded(fromHistory);
                this.loadCommentsAndHistory(ticketApiRef(fromHistory));
              } else {
                this.loadError.set(
                  'No se pudo cargar el detalle del ticket o no tiene permiso para verlo.',
                );
                this.loading.set(false);
              }
            },
            error: () => {
              this.loadError.set('No se pudo cargar el detalle del ticket.');
              this.loading.set(false);
            },
          });
          return;
        }
        if (!found) {
          this.loadError.set('No se pudo cargar el detalle del ticket o no tiene permiso para verlo.');
          this.loading.set(false);
          return;
        }
        this.applyTicket(found);
        this.canonicalizeUrlIfNeeded(found);
        this.loadCommentsAndHistory(ticketApiRef(found));
      },
      error: () => {
        this.loadError.set('No se pudo cargar el detalle del ticket.');
        this.loading.set(false);
      },
    });
  }

  private applyTicket(t: Ticket): void {
    this.ticket.set(t);
    this.assignedUserControl.setValue(t.assignedUserId ?? null, { emitEvent: false });
    this.loading.set(false);
  }

  private loadCommentsAndHistory(publicId: string): void {
    this.ticketService.getComments(publicId).subscribe({
      next: (c) => this.comments.set(normalizeTicketComments(c)),
      error: () => this.comments.set([]),
    });
    this.reloadAttachments(publicId);
    this.reloadHistory(publicId);
  }

  private reloadAttachments(publicId: string): void {
    this.ticketService.getAttachments(publicId).subscribe({
      next: (list) => this.attachments.set(list),
      error: () => this.attachments.set([]),
    });
  }

  private applyHistory(raw: unknown): void {
    this.history.set(normalizeTicketHistoryList(raw));
  }

  private activeTicketApiRef(): string {
    const t = this.ticket();
    return t ? ticketApiRef(t) : '';
  }

  private reloadHistory(publicId: string): void {
    this.ticketService.getHistory(publicId).subscribe({
      next: (h) => this.applyHistory(h),
      error: () => this.history.set([]),
    });
  }

  private loadAssignableUsers(): void {
    this.userService.getAll().subscribe({
      next: (users) => {
        this.assignableUsers.set(users.filter((u) => u.isActive && this.isAssignableRole(u.roleName)));
      },
      error: () => this.assignableUsers.set([]),
    });
  }

  private isAssignableRole(roleName: string | null | undefined): boolean {
    const role = (roleName ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLowerCase();
    if (!role) {
      return false;
    }
    return (
      role.includes('admin') ||
      role.includes('administrador') ||
      role.includes('technician') ||
      role.includes('technical') ||
      role.includes('tecnico')
    );
  }

  userDisplayName(user: User): string {
    const fullName = `${user.firstName} ${user.lastName}`.trim();
    return fullName || user.username;
  }

  private syncPermissionsFromSession(): void {
    const fromUser = this.sessionService.currentUser()?.permissions;
    if (fromUser?.length) {
      this.permissionService.setPermissions(fromUser);
    }
  }

  private userCanInteractWithTicket(t: Ticket): boolean {
    const userId =
      toUserId(this.sessionService.currentUser()?.id) ?? this.tokenService.getUserId();
    if (!userId) {
      return false;
    }
    if (this.sessionService.isEndUser()) {
      return ticketCreatedByUserId(t) === userId;
    }
    if (this.sessionService.isTechnician()) {
      const assignedId = ticketAssignedUserId(t);
      const createdId = ticketCreatedByUserId(t);
      return (
        (assignedId != null && assignedId === userId) ||
        createdId === userId
      );
    }
    return true;
  }

  onReplyClick(comment: TicketComment): void {
    this.editingComment.set(null);
    this.replyingTo.set(comment);
  }

  cancelReply(): void {
    this.replyingTo.set(null);
  }

  onEditClick(comment: TicketComment): void {
    this.replyingTo.set(null);
    this.editingComment.set(comment);
  }

  cancelEdit(): void {
    this.editingComment.set(null);
  }

  submitEdit(payload: {
    comment: TicketComment;
    content: string;
    files: File[];
    removeAttachmentIds: number[];
  }): void {
    const publicId = this.activeTicketApiRef();
    if (!publicId) {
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
    this.ticketService
      .updateComment(publicId, payload.comment.id, { content })
      .pipe(
        switchMap(() => {
          if (!payload.removeAttachmentIds.length) {
            return of(null);
          }
          return forkJoin(
            payload.removeAttachmentIds.map((attachmentId) =>
              this.ticketService.deleteTicketCommentAttachment(
                publicId,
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
          return this.ticketService.uploadTicketCommentAttachments(
            publicId,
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
          this.reloadComments(publicId);
          this.reloadHistory(publicId);
        },
        error: (err: Error) => {
          this.savingEdit.set(false);
          this.reloadComments(publicId);
          this.confirmDialog.error(err.message || 'No se pudo editar el comentario');
        },
      });
  }

  async deleteComment(comment: TicketComment): Promise<void> {
    const publicId = this.activeTicketApiRef();
    if (!publicId || this.deletingCommentId()) {
      return;
    }
    const confirmed = await this.confirmDialog.confirm(
      'Eliminar comentario',
      '¿Confirma que desea eliminar este comentario? Si tiene respuestas, también se eliminarán.',
    );
    if (!confirmed) {
      return;
    }
    this.deletingCommentId.set(comment.id);
    this.ticketService.deleteComment(publicId, comment.id).subscribe({
      next: () => {
        if (this.replyingTo()?.id === comment.id) {
          this.replyingTo.set(null);
        }
        if (this.editingComment()?.id === comment.id) {
          this.editingComment.set(null);
        }
        this.deletingCommentId.set(null);
        this.reloadComments(publicId);
        this.reloadHistory(publicId);
        this.confirmDialog.success('Comentario eliminado');
      },
      error: (err: Error) => {
        this.deletingCommentId.set(null);
        this.confirmDialog.error(err.message || 'No se pudo eliminar el comentario');
      },
    });
  }

  onCommentFilesChanged(files: PendingUploadFile[]): void {
    this.pendingCommentFiles.set(files);
  }

  hasCommentBody(html: string | null | undefined): boolean {
    const text = plainTextFromHtml(html ?? '');
    return !!text && !isTicketCommentPlaceholderContent(html ?? '');
  }

  isPlaceholderComment(comment: TicketComment): boolean {
    return isTicketCommentPlaceholderContent(comment.content);
  }

  openCommentAttachments(attachments: TicketCommentAttachment[], index = 0): void {
    if (!attachments.length) {
      return;
    }
    const viewerFiles: AttachmentViewerFile[] = attachments.map((f) => ({
      fileName: f.fileName,
      contentType: f.contentType,
      fileSize: f.fileSize,
      previewUrl: f.previewUrl,
      downloadUrl: f.downloadUrl,
    }));
    this.attachmentViewer.open(viewerFiles, index);
  }

  isTicketAttachmentImage(file: TicketAttachment): boolean {
    return isImageAttachmentType(file.contentType, file.fileName);
  }

  ticketAttachmentFetchUrl(file: TicketAttachment): string | undefined {
    return file.downloadUrl;
  }

  openTicketAttachments(index = 0): void {
    const list = this.attachments();
    if (!list.length) {
      return;
    }
    const viewerFiles: AttachmentViewerFile[] = list.map((f) => ({
      fileName: f.fileName,
      contentType: f.contentType,
      fileSize: f.fileSize,
      downloadUrl: f.downloadUrl,
    }));
    this.attachmentViewer.open(viewerFiles, index);
  }

  addComment(): void {
    const publicId = this.activeTicketApiRef();
    const raw = (this.commentControl.value ?? '').trim();
    const hasFiles = this.pendingCommentFiles().length > 0;
    const content = this.prepareCommentContent(raw, hasFiles);
    if (!publicId || !content || !this.canAddComment()) {
      return;
    }
    this.persistComment(publicId, { content }, false, this.pendingCommentFiles());
  }

  submitReply(payload: { parent: TicketComment; content: string; files: File[] }): void {
    const publicId = this.activeTicketApiRef();
    if (!publicId || !this.canAddComment()) {
      return;
    }
    const hasFiles = payload.files.length > 0;
    const content = this.prepareCommentContent(contentToCommentHtml(payload.content), hasFiles);
    if (!content) {
      return;
    }
    this.persistComment(
      publicId,
      { content, parentCommentId: payload.parent.id },
      true,
      payload.files.map((file) => ({ file, name: file.name, sizeLabel: '' })),
    );
  }

  private prepareCommentContent(rawHtml: string, hasFiles: boolean): string | null {
    if (this.hasCommentBody(rawHtml)) {
      return contentToCommentHtml(rawHtml);
    }
    if (hasFiles) {
      return contentToCommentHtml(TICKET_COMMENT_ATTACHMENTS_PLACEHOLDER);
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
      return contentToCommentHtml(TICKET_COMMENT_ATTACHMENTS_PLACEHOLDER);
    }
    if (this.hasCommentBody(originalHtml)) {
      return originalHtml;
    }
    return null;
  }

  private persistComment(
    publicId: string,
    dto: { content: string; parentCommentId?: number },
    isReply = false,
    pendingFiles: PendingUploadFile[] | File[] = [],
  ): void {
    const files = pendingFiles.map((f) => ('file' in f ? f.file : f));

    if (isReply) {
      this.savingReply.set(true);
    } else {
      this.savingComment.set(true);
    }

    this.ticketService
      .addComment(publicId, dto)
      .pipe(
        switchMap((comment) => {
          if (!files.length) {
            return of(comment);
          }
          if (!comment.id) {
            throw new Error('No se recibió el identificador del comentario creado.');
          }
          return this.ticketService.uploadTicketCommentAttachments(publicId, comment.id, files).pipe(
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
            this.savingReply.set(false);
          } else {
            this.commentControl.reset('');
            this.pendingCommentFiles.set([]);
            this.commentFileUpload()?.clear();
            this.savingComment.set(false);
          }
          this.reloadComments(publicId);
          this.reloadHistory(publicId);
          if (files.length) {
            void this.confirmDialog.success(
              isReply ? 'Respuesta y archivos guardados' : 'Comentario y archivos guardados',
            );
          }
        },
        error: (err: unknown) => {
          this.savingComment.set(false);
          this.savingReply.set(false);
          this.reloadComments(publicId);
          this.confirmDialog.error(
            getApiErrorMessage(
              err,
              isReply ? 'No se pudo publicar la respuesta' : 'No se pudo agregar el comentario',
            ),
          );
        },
      });
  }

  private reloadComments(publicId: string): void {
    this.ticketService.getComments(publicId).subscribe({
      next: (c) => this.comments.set(normalizeTicketComments(c)),
      error: () => this.comments.set([]),
    });
  }

  deleteTicket(): void {
    const t = this.ticket();
    if (!t || !this.canDeleteTicket()) {
      return;
    }
    void this.confirmDialog
      .confirm('Eliminar ticket', `¿Eliminar el ticket «${t.title}»? Esta acción no se puede deshacer.`)
      .then((ok) => {
        if (!ok) {
          return;
        }
        this.ticketService.delete(ticketApiRef(t)).subscribe({
          next: () => {
            this.confirmDialog.success('Ticket eliminado');
            void this.router.navigate(
              this.sessionService.isEndUser() ? ['/app/tickets/my'] : ['/app/tickets'],
            );
          },
          error: (err: unknown) =>
            this.confirmDialog.error(getApiErrorMessage(err, 'No se pudo eliminar el ticket')),
        });
      });
  }

  closeTicket(): void {
    const t = this.ticket();
    const publicId = this.activeTicketApiRef();
    if (!t || !publicId) {
      return;
    }
    if (!canCloseTicket(t)) {
      void this.confirmDialog.error('No se puede cerrar un ticket que no ha sido tomado.');
      return;
    }
    void this.confirmDialog
      .confirm('Cerrar ticket', `¿Confirma que desea cerrar el ticket «${t.title}»?`)
      .then((ok) => {
        if (!ok) {
          return;
        }
        this.ticketService.close(publicId).subscribe({
          next: (updated) => {
            this.ticket.set(updated);
            this.assignedUserControl.setValue(updated.assignedUserId ?? null, { emitEvent: false });
            this.replyingTo.set(null);
            this.editingComment.set(null);
            this.commentControl.reset();
            this.pendingCommentFiles.set([]);
            this.confirmDialog.success('Ticket cerrado');
            this.reloadComments(publicId);
            this.reloadHistory(publicId);
          },
          error: (err: unknown) =>
            this.confirmDialog.error(getApiErrorMessage(err, 'No se pudo cerrar el ticket')),
        });
      });
  }

  assignTicket(): void {
    const t = this.ticket();
    const assignedUserId = this.assignedUserControl.value;
    if (!t || !assignedUserId || this.assigning()) {
      return;
    }
    if (t.assignedUserId === assignedUserId) {
      return;
    }
    this.assigning.set(true);
    this.ticketService.assign(ticketApiRef(t), { assignedUserId }).subscribe({
      next: (updated) => {
        this.ticket.set(updated);
        this.assignedUserControl.setValue(updated.assignedUserId ?? null, { emitEvent: false });
        this.assigning.set(false);
        this.confirmDialog.success('Caso asignado correctamente');
        this.reloadHistory(ticketApiRef(updated));
      },
      error: (err: Error) => {
        this.assigning.set(false);
        this.confirmDialog.error(err.message || 'No se pudo asignar el caso');
      },
    });
  }
}
