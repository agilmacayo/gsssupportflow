import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { ProjectService } from '../../../core/services/project.service';

@Component({
  selector: 'app-project-form',
  standalone: true,
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatButtonModule, RouterLink, PageHeaderComponent],
  templateUrl: './project-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly projectService = inject(ProjectService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  readonly loading = signal(false);
  readonly isEdit = signal(false);
  private projectId: number | null = null;

  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    description: [''],
    startDate: [''],
    endDate: [''],
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.isEdit.set(true);
      this.projectId = +id;
      this.projectService.getById(this.projectId).subscribe((p) => this.form.patchValue(p));
    }
  }

  submit(): void {
    if (this.form.invalid) return;
    this.loading.set(true);
    const dto = this.form.getRawValue();
    const req =
      this.isEdit() && this.projectId
        ? this.projectService.update(this.projectId, dto)
        : this.projectService.create(dto);
    req.subscribe({
      next: (p) => {
        this.loading.set(false);
        this.confirmDialog.success('Project saved');
        void this.router.navigate(['/app/projects', p.id]);
      },
      error: (err: Error) => {
        this.loading.set(false);
        this.confirmDialog.error(err.message || 'Save failed');
      },
    });
  }
}
