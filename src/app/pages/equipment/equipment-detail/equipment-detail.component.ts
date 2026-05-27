import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { HasPermissionDirective } from '../../../shared/directives/has-permission.directive';
import { EquipmentStatus } from '../../../core/models/enums';
import {
  Equipment,
  EquipmentAssignmentHistory,
  EquipmentComponent,
} from '../../../core/models/equipment.models';
import { EquipmentService } from '../../../core/services/equipment.service';
import { equipmentStatusLabelEs, formatDateEs } from '../../../shared/utils/display-labels';
import { EquipmentFormComponent } from '../equipment-form/equipment-form.component';

@Component({
  selector: 'app-equipment-detail',
  standalone: true,
  imports: [HasPermissionDirective, MatDialogModule],
  templateUrl: './equipment-detail.component.html',
  styleUrl: './equipment-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EquipmentDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly equipmentService = inject(EquipmentService);
  private readonly dialog = inject(MatDialog);

  readonly equipment = signal<Equipment | null>(null);
  readonly components = signal<EquipmentComponent[]>([]);
  readonly history = signal<EquipmentAssignmentHistory[]>([]);
  readonly loading = signal(true);
  private equipmentId = 0;

  ngOnInit(): void {
    this.equipmentId = +this.route.snapshot.paramMap.get('id')!;
    this.reload();
  }

  reload(): void {
    const id = this.equipmentId;
    this.loading.set(true);
    this.equipmentService.getById(id).subscribe({
      next: (e) => {
        this.equipment.set(e);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
    this.equipmentService.getComponents(id).subscribe((c) => this.components.set(c));
    this.equipmentService.getAssignmentHistory(id).subscribe({
      next: (h) => this.history.set(h),
      error: () => this.history.set([]),
    });
  }

  statusLabel(status: EquipmentStatus): string {
    return equipmentStatusLabelEs(status);
  }

  statusClass(status: EquipmentStatus): string {
    const map: Record<number, string> = {
      [EquipmentStatus.Available]: 'badge-active',
      [EquipmentStatus.Assigned]: 'badge-open',
      [EquipmentStatus.Maintenance]: 'badge-medium',
      [EquipmentStatus.Retired]: 'badge-inactive',
    };
    return map[status] ?? 'badge-inactive';
  }

  formatDate(value: string | undefined): string {
    return formatDateEs(value);
  }

  openEditModal(): void {
    const dialogRef = this.dialog.open(EquipmentFormComponent, {
      width: '600px',
      maxWidth: '90vw',
      panelClass: 'custom-dialog-container',
      autoFocus: false,
      data: { id: this.equipmentId },
    });
    dialogRef.afterClosed().subscribe((result) => {
      if (result) this.reload();
    });
  }
}
