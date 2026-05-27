import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { HasPermissionDirective } from '../../../shared/directives/has-permission.directive';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { OrganizationService } from '../../../core/services/organization.service';

@Component({
  selector: 'app-organization-page',
  standalone: true,
  imports: [ReactiveFormsModule, PageHeaderComponent, HasPermissionDirective],
  templateUrl: './organization-page.component.html',
  styleUrl: './organization-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrganizationPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly organizationService = inject(OrganizationService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly validationAlert = signal('');

  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    logo: [''],
    address: [''],
    phone: [''],
    email: ['', Validators.email],
    website: [''],
    taxId: [''],
    description: [''],
  });

  ngOnInit(): void {
    this.organizationService.get().subscribe({
      next: (org) => {
        this.form.patchValue(org);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      if (this.form.controls.email.errors?.['email']) {
        this.validationAlert.set('Ingrese un correo electrónico válido.');
      } else {
        this.validationAlert.set('Complete los campos obligatorios.');
      }
      return;
    }

    this.validationAlert.set('');
    this.saving.set(true);
    this.organizationService.update(this.form.getRawValue()).subscribe({
      next: (org) => {
        this.form.patchValue(org);
        this.saving.set(false);
        this.confirmDialog.success('Organización actualizada correctamente.');
      },
      error: (err: Error) => {
        this.saving.set(false);
        this.confirmDialog.error(err.message || 'No se pudo actualizar la organización.');
      },
    });
  }
}
