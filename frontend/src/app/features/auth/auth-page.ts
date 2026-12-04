import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Auth } from '../../core/auth';
import { Api, errorMessage } from '../../core/api';
import { Icon } from '../../shared/ui';
@Component({ standalone: true, imports: [ReactiveFormsModule, RouterLink, MatButtonModule, MatFormFieldModule, MatInputModule, Icon], template: `
 <div class="auth-shell"><section class="auth-story"><a class="brand" routerLink="/login"><span class="brand-mark"><app-icon name="leaf"/></span>smartexpense</a><div><div class="eyebrow">MỖI NGÀY MỘT CHÚT, TƯƠNG LAI THÊM VỮNG</div><h1>Hiểu dòng tiền.<br>Chủ động cuộc sống.</h1><p>Một nơi để theo dõi chi tiêu, chia sẻ cùng nhóm và biến những dự định thành hiện thực.</p><div class="auth-illustration"><div class="illustration-ring"></div><app-icon name="leaf"/><div class="illustration-chip"><app-icon name="check"/>Từng bước đạt mục tiêu</div></div></div><small>Quản lý cá nhân & nhóm · VND · Dữ liệu của bạn</small></section>
 <section class="auth-form"><div class="auth-card"><span class="eyebrow green">CHÀO MỪNG ĐẾN SMART EXPENSE</span><h2>{{title}}</h2><p class="muted">{{description}}</p>
 @if (message()) {<div class="success-box" role="status">{{message()}}</div>} @if (error()) {<div class="error-box" role="alert">{{error()}}</div>}
 <form [formGroup]="form" (ngSubmit)="submit()">
 @if (mode === 'register') {<mat-form-field appearance="outline"><mat-label>Họ và tên</mat-label><input matInput formControlName="name" autocomplete="name"><mat-error>Nhập họ tên từ 2 ký tự.</mat-error></mat-form-field>}
 @if (mode === 'login' || mode === 'register' || mode === 'forgot-password') {<mat-form-field appearance="outline"><mat-label>Email</mat-label><input matInput formControlName="email" type="email" autocomplete="email"><mat-error>Email chưa hợp lệ.</mat-error></mat-form-field>}
 @if (mode === 'login' || mode === 'register' || mode === 'reset-password') {<mat-form-field appearance="outline"><mat-label>Mật khẩu</mat-label><input matInput formControlName="password" type="password" [autocomplete]="mode === 'login' ? 'current-password' : 'new-password'"><mat-error>{{mode === 'login' ? 'Nhập mật khẩu.' : 'Mật khẩu cần ít nhất 12 ký tự.'}}</mat-error></mat-form-field>}
 @if (mode === 'login') {<a routerLink="/forgot-password" class="forgot-link">Quên mật khẩu?</a>}
 <button mat-flat-button class="full" [disabled]="busy()">{{busy() ? 'Đang xử lý…' : button}}</button>
 </form><p class="auth-switch">{{mode === 'login' ? 'Chưa có tài khoản?' : 'Đã có tài khoản?'}} <a [routerLink]="mode === 'login' ? '/register' : '/login'">{{mode === 'login' ? 'Tạo tài khoản' : 'Đăng nhập'}}</a></p><div class="auth-security"><app-icon name="shield"/>Mật khẩu được mã hóa. Quyền riêng tư được tôn trọng.</div></div></section></div>` })
export class AuthPage {
 private route = inject(ActivatedRoute); private router = inject(Router); private fb = inject(FormBuilder); private api = inject(Api); private auth = inject(Auth);
 mode: string = this.route.snapshot.data['mode'] || 'login'; error = signal(''); message = signal(''); busy = signal(false);
 private token = new URLSearchParams(location.hash.slice(1)).get('token') || '';
 form = this.fb.nonNullable.group({ name: ['', this.mode === 'register' ? [Validators.required, Validators.minLength(2)] : []], email: ['', ['login', 'register', 'forgot-password'].includes(this.mode) ? [Validators.required, Validators.email] : []], password: ['', ['login', 'register', 'reset-password'].includes(this.mode) ? [Validators.required, Validators.minLength(this.mode === 'login' ? 1 : 12), Validators.maxLength(72)] : []] });
 get title() { return ({ login: 'Rất vui được gặp lại bạn', register: 'Bắt đầu hành trình của bạn', 'forgot-password': 'Lấy lại quyền truy cập', 'reset-password': 'Tạo mật khẩu mới', 'verify-email': 'Xác minh email' } as Record<string,string>)[this.mode]; }
 get description() { return this.mode === 'login' ? 'Đăng nhập để tiếp tục quản lý tài chính của bạn.' : this.mode === 'register' ? 'Tạo tài khoản và bắt đầu kiểm soát từng khoản chi.' : 'Làm theo hướng dẫn để bảo vệ tài khoản của bạn.'; }
 get button() { return ({ login: 'Đăng nhập', register: 'Tạo tài khoản', 'forgot-password': 'Gửi liên kết khôi phục', 'reset-password': 'Lưu mật khẩu', 'verify-email': 'Xác minh email' } as any)[this.mode]; }
 submit() {
   this.form.markAllAsTouched(); if (this.form.invalid || this.busy()) return; this.busy.set(true); this.error.set('');
   const d = this.form.getRawValue();
   const request = this.mode === 'login' ? this.auth.login({ email: d.email, password: d.password }) : this.api.post(`auth/${this.mode}`, this.mode === 'register' ? d : this.mode === 'forgot-password' ? { email: d.email } : this.mode === 'reset-password' ? { token: this.token, password: d.password } : { token: this.token });
   request.subscribe({ next: (r: any) => { this.busy.set(false); if (this.mode === 'login') { const target = this.route.snapshot.queryParamMap.get('returnUrl'); this.router.navigateByUrl(target?.startsWith('/') && !target.startsWith('//') ? target : '/dashboard'); } else if (this.mode === 'register') { this.router.navigate(['/login'], { queryParams: { registered: true } }); } else this.message.set(r.message || 'Thao tác thành công.'); }, error: e => { this.busy.set(false); this.error.set(errorMessage(e)); } });
 }
}
