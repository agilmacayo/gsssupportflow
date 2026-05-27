import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { EquipmentService } from '../../../core/services/equipment.service';

@Component({
  selector: 'app-template-form',
  standalone: true,
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatButtonModule, RouterLink, PageHeaderComponent],
  templateUrl: './template-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TemplateFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly equipmentService = inject(EquipmentService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  readonly loading = signal(false);
  readonly isEdit = signal(false);
  readonly validationAlert = signal('');
  private templateId: number | null = null;

  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    cpu: [''],
    ram: [''],
    storage: [''],
    screen: [''],
    operatingSystem: [''],
    specifications: [''],
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.isEdit.set(true);
      this.templateId = +id;
      this.equipmentService.getTemplate(this.templateId).subscribe((t) => this.form.patchValue(t));
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.validationAlert.set('Complete los campos obligatorios.');
      return;
    }
    this.validationAlert.set('');
    this.loading.set(true);
    const dto = this.form.getRawValue();
    const req =
      this.isEdit() && this.templateId
        ? this.equipmentService.updateTemplate(this.templateId, dto)
        : this.equipmentService.createTemplate(dto);
    req.subscribe({
      next: () => {
        this.loading.set(false);
        this.validationAlert.set('');
        this.confirmDialog.success('Template saved');
        void this.router.navigate(['/app/equipment-serialization']);
      },
      error: (err: Error) => {
        this.loading.set(false);
        this.confirmDialog.error(err.message || 'Save failed');
      },
    });
  }
}
