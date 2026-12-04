import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, finalize, map, Observable, of, shareReplay, switchMap, tap, throwError } from 'rxjs';
import { User } from './api';
interface Tokens { accessToken: string; refreshToken: string; user: User }
@Injectable({ providedIn: 'root' })
export class Auth {
 private http = inject(HttpClient); private router = inject(Router);
 user = signal<User | null>(null); accessToken = signal<string | null>(null);
 private refreshing?: Observable<Tokens>;
 private save(t: Tokens) { this.accessToken.set(t.accessToken); this.user.set(t.user); sessionStorage.setItem('smart-expense-refresh', t.refreshToken); }
 login(body: any) { return this.http.post<{ data: Tokens }>('/api/v1/auth/login', body).pipe(map(r => r.data), tap(t => this.save(t))); }
 refresh() {
   if (!this.refreshing) {
     const token = sessionStorage.getItem('smart-expense-refresh');
     if (!token) return throwError(() => new Error('Chưa đăng nhập.'));
     this.refreshing = this.http.post<{ data: Tokens }>('/api/v1/auth/refresh', { refreshToken: token }).pipe(map(r => r.data), tap(t => this.save(t)), catchError(e => { this.clear(); return throwError(() => e); }), finalize(() => this.refreshing = undefined), shareReplay({ bufferSize: 1, refCount: false }));
   }
   return this.refreshing;
 }
 ensure() { return this.accessToken() ? of(true) : this.refresh().pipe(map(() => true), catchError(() => of(false))); }
 clear() { this.user.set(null); this.accessToken.set(null); sessionStorage.removeItem('smart-expense-refresh'); }
 logout(all = false) { this.http.post(`/api/v1/auth/${all ? 'logout-all' : 'logout'}`, {}).pipe(finalize(() => { this.clear(); this.router.navigateByUrl('/login'); })).subscribe({ error: () => {} }); }
}
export const authGuard: CanActivateFn = (_route, state) => {
 const auth = inject(Auth); const router = inject(Router);
 return auth.ensure().pipe(map(ok => ok ? true : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } })));
};
export const adminGuard: CanActivateFn = () => { const auth = inject(Auth); const router = inject(Router); return auth.ensure().pipe(map(ok => ok && auth.user()?.role === 'ADMIN' ? true : router.createUrlTree(['/dashboard']))); };
export const authInterceptor: HttpInterceptorFn = (req, next) => {
 const auth = inject(Auth); const router = inject(Router);
 const api = req.url.startsWith('/api/v1/'); const open = /\/auth\/(login|register|refresh|forgot-password|reset-password|verify-email)$/.test(req.url);
 const send = api && !open && auth.accessToken() ? req.clone({ setHeaders: { Authorization: `Bearer ${auth.accessToken()}` } }) : req;
 return next(send).pipe(catchError((e: HttpErrorResponse) => {
   if (e.status !== 401 || !api || open) return throwError(() => e);
   return auth.refresh().pipe(switchMap(() => next(req.clone({ setHeaders: { Authorization: `Bearer ${auth.accessToken()}` } }))), catchError(error => { auth.clear(); router.navigateByUrl('/login'); return throwError(() => error); }));
 }));
};
