import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { saveAs } from 'file-saver';
import { DateInputComponent } from '../../../shared/components/date-input/date-input.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { ReportType } from '../../../core/models/enums';
import { reportTypeOptions } from '../../../shared/utils/display-labels';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { ReportService } from '../../../core/services/report.service';

@Component({
  selector: 'app-reports-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    PageHeaderComponent,
    DateInputComponent,
  ],
  templateUrl: './reports-page.component.html',
  styleUrl: './reports-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReportsPageComponent {
  private readonly fb = inject(FormBuilder);
  private readonly reportService = inject(ReportService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  readonly loading = signal(false);

  readonly typeOptions = reportTypeOptions();

  readonly form = this.fb.nonNullable.group({
    reportType: [ReportType.Tickets],
    from: [''],
    to: [''],
  });

  download(): void {
    const { reportType, from, to } = this.form.getRawValue();
    this.loading.set(true);
    this.reportService.download(reportType, from || undefined, to || undefined).subscribe({
      next: (blob) => {
        this.loading.set(false);
        saveAs(blob, `reporte-${ReportType[reportType]}.xlsx`);
        this.confirmDialog.success('Reporte descargado');
      },
      error: (err: Error) => {
        this.loading.set(false);
        this.confirmDialog.error(err.message || 'No se pudo descargar el reporte');
      },
    });
  }
}
