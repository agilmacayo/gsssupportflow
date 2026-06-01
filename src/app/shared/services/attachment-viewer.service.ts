import { Injectable, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { AttachmentViewerComponent } from '../components/attachment-viewer/attachment-viewer.component';
import { AttachmentViewerData, AttachmentViewerFile } from '../utils/attachment-preview.util';

@Injectable({ providedIn: 'root' })
export class AttachmentViewerService {
  private readonly dialog = inject(MatDialog);

  open(files: AttachmentViewerFile[], startIndex = 0): void {
    if (!files.length) {
      return;
    }
    const index = Math.min(Math.max(startIndex, 0), files.length - 1);
    this.dialog.open(AttachmentViewerComponent, {
      width: 'min(960px, 96vw)',
      maxWidth: '96vw',
      maxHeight: '92vh',
      panelClass: ['custom-dialog-container', 'attachment-viewer-dialog'],
      autoFocus: false,
      data: { files, startIndex: index } satisfies AttachmentViewerData,
    });
  }

  openSingle(file: AttachmentViewerFile): void {
    this.open([file], 0);
  }
}
