import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { HasPermissionDirective } from '../../../shared/directives/has-permission.directive';
import { EquipmentStatus } from '../../../core/models/enums';
import {
  Equipment,
  EquipmentAssignmentHistory,
  EquipmentComponent,
} from '../../../core/models/equipment.models';
import { EquipmentService } from '../../../core/services/equipment.service';
import { equipmentStatusLabelEs, formatDateEs } from '../../../shared/utils/display-labels';

@Component({
  selector: 'app-equipment-detail',
  standalone: true,
  imports: [PageHeaderComponent, RouterLink, HasPermissionDirective],
  templateUrl: './equipment-detail.component.html',
  styleUrl: './equipment-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EquipmentDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly equipmentService = inject(EquipmentService);

  readonly equipment = signal<Equipment | null>(null);
  readonly components = signal<EquipmentComponent[]>([]);
  readonly history = signal<EquipmentAssignmentHistory[]>([]);
  readonly loading = signal(true);

  ngOnInit(): void {
    const id = +this.route.snapshot.paramMap.get('id')!;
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
}
