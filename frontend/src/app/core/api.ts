import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map } from 'rxjs';
export interface Page<T = any> { items: T[]; total: number; page: number; limit: number; pages: number }
export interface User { id: string; email: string; name: string; role: 'USER' | 'ADMIN'; emailVerified: boolean; avatarId: string | null; preferences: any }
export interface Option { value: string; label: string }
export const errorMessage = (e: any): string => {
 const message = e?.error?.error?.message || e?.error?.message;
 return Array.isArray(message) ? message.join(' · ') : message || (e?.status === 0 ? 'Không kết nối được máy chủ. Kiểm tra backend, MySQL và Redis.' : 'Thao tác thất bại. Vui lòng thử lại.');
};
@Injectable({ providedIn: 'root' })
export class Api {
 private http = inject(HttpClient);
 get<T = any>(path: string, params: Record<string, any> = {}) { return this.http.get<{ data: T }>(`/api/v1/${path}`, { params: Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v != null)) }).pipe(map(r => r.data)); }
 post<T = any>(path: string, body: any, key = crypto.randomUUID()) { return this.http.post<{ data: T }>(`/api/v1/${path}`, body, { headers: { 'Idempotency-Key': key } }).pipe(map(r => r.data)); }
 patch<T = any>(path: string, body: any) { return this.http.patch<{ data: T }>(`/api/v1/${path}`, body).pipe(map(r => r.data)); }
 delete<T = any>(path: string) { return this.http.delete<{ data: T }>(`/api/v1/${path}`).pipe(map(r => r.data)); }
 download(path: string, params: Record<string, any> = {}) { return this.http.get(`/api/v1/${path}`, { params, responseType: 'blob' }); }
}
export const localDate = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
