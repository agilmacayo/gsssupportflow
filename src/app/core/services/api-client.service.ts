import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, OperatorFunction, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Answer } from '../models/answer.model';
import { ApiError } from './api-error';

@Injectable({ providedIn: 'root' })
export class ApiClientService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  get<T>(path: string, params?: Record<string, string | number | boolean>): Observable<Answer<T>> {
    return this.http.get<Answer<T>>(`${this.baseUrl}${path}`, { params: this.toParams(params) });
  }

  post<T>(path: string, body?: unknown): Observable<Answer<T>> {
    return this.http.post<Answer<T>>(`${this.baseUrl}${path}`, body ?? {});
  }

  put<T>(path: string, body?: unknown): Observable<Answer<T>> {
    return this.http.put<Answer<T>>(`${this.baseUrl}${path}`, body ?? {});
  }

  patch<T>(path: string, body?: unknown): Observable<Answer<T>> {
    return this.http.patch<Answer<T>>(`${this.baseUrl}${path}`, body ?? {});
  }

  delete<T>(path: string): Observable<Answer<T>> {
    return this.http.delete<Answer<T>>(`${this.baseUrl}${path}`);
  }

  postForm<T>(path: string, formData: FormData): Observable<Answer<T>> {
    return this.http.post<Answer<T>>(`${this.baseUrl}${path}`, formData);
  }

  getBlob(path: string, params?: Record<string, string | number | boolean>): Observable<Blob> {
    return this.http.get(`${this.baseUrl}${path}`, {
      params: this.toParams(params),
      responseType: 'blob',
    });
  }

  unwrap<T>(answer: Answer<T>): T {
    if (answer.status >= 200 && answer.status < 300) {
      if (answer.response !== undefined && answer.response !== null) {
        return answer.response;
      }
      // Éxito sin payload (p. ej. algunos DELETE)
      return true as T;
    }
    throw new ApiError(answer.message ?? 'Request failed.', answer.status);
  }

  unwrap$<T>(): OperatorFunction<Answer<T>, T> {
    return map((answer) => this.unwrap(answer));
  }

  private toParams(params?: Record<string, string | number | boolean>): HttpParams | undefined {
    if (!params) {
      return undefined;
    }
    let httpParams = new HttpParams();
    Object.entries(params).forEach(([key, value]) => {
      httpParams = httpParams.set(key, String(value));
    });
    return httpParams;
  }
}
