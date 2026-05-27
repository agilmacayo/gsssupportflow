import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ReportType } from '../models/enums';
import { ReportFile } from '../models/report.models';
import { ApiClientService } from './api-client.service';

@Injectable({ providedIn: 'root' })
export class ReportService {
  private readonly api = inject(ApiClientService);

  private reportTypeName(type: ReportType): string {
    return ReportType[type];
  }

  generate(type: ReportType, from?: string, to?: string): Observable<ReportFile> {
    const params: Record<string, string> = {};
    if (from) params['from'] = from;
    if (to) params['to'] = to;
    return this.api.get<ReportFile>(`/reports/${this.reportTypeName(type)}`, params).pipe(this.api.unwrap$());
  }

  download(type: ReportType, from?: string, to?: string): Observable<Blob> {
    const params: Record<string, string> = {};
    if (from) params['from'] = from;
    if (to) params['to'] = to;
    return this.api.getBlob(`/reports/${this.reportTypeName(type)}/download`, params);
  }
}
