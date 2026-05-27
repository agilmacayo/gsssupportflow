import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { HasPermissionDirective } from '../../../shared/directives/has-permission.directive';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { OrganizationService } from '../../../core/services/organization.service';

@Component({
  selector: 'app-organization-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    PageHeaderComponent,
    HasPermissionDirective,
  ],
  templateUrl: './organization-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrganizationPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly organizationService = inject(OrganizationService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  readonly loading = signal(true);
  readonly saving = signal(false);

  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    logo: [''],
    address: [''],
    phone: [''],
    email: [''],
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
    if (this.form.invalid) return;
    this.saving.set(true);
    this.organizationService.update(this.form.getRawValue()).subscribe({
      next: (org) => {
        this.form.patchValue(org);
        this.saving.set(false);
        this.confirmDialog.success('Organization updated');
      },
      error: (err: Error) => {
        this.saving.set(false);
        this.confirmDialog.error(err.message || 'Update failed');
      },
    });
  }
}
