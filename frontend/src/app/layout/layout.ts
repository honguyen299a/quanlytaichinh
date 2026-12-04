import { Component, DestroyRef, inject, signal, OnInit } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { MatBadgeModule } from '@angular/material/badge';
import { Auth } from '../core/auth';
import { Api, Page } from '../core/api';
import { Icon, Ui } from '../shared/ui';
@Component({ standalone: true, imports: [RouterLink, RouterLinkActive, RouterOutlet, MatButtonModule, MatMenuModule, MatBadgeModule, Icon], template: `
 <div class="app-shell"><aside class="sidebar" [class.open]="mobile()"><a routerLink="/dashboard" class="brand"><span class="brand-mark"><app-icon name="leaf"/></span><span>smart<span class="brand-light">expense</span><small>CHI TIÊU THÔNG MINH</small></span></a>
 <div class="nav-label">KHÔNG GIAN CỦA BẠN</div><nav>@for (item of navigation; track item.path) {<a [routerLink]="item.path" routerLinkActive="active" (click)="mobile.set(false)"><app-icon [name]="item.icon"/><span>{{item.label}}</span></a>}</nav>
 <div class="nav-label">TÀI KHOẢN</div><nav><a routerLink="/profile" routerLinkActive="active" (click)="mobile.set(false)"><app-icon name="user"/>Hồ sơ & cài đặt</a>@if (auth.user()?.role === 'ADMIN') {<a routerLink="/admin" routerLinkActive="active" (click)="mobile.set(false)"><app-icon name="shield"/>Quản trị hệ thống</a>}</nav>
 <div class="sidebar-note"><app-icon name="shield"/><strong>Tài chính trong tầm tay</strong><p>Mỗi khoản chi nhỏ, một bước tiến tới mục tiêu lớn.</p></div><button class="sidebar-user" [matMenuTriggerFor]="userMenu"><span class="avatar">{{auth.user()?.name?.slice(0,1)}}</span><span><strong>{{auth.user()?.name}}</strong><small>{{auth.user()?.email}}</small></span><app-icon name="down"/></button>
 </aside>@if (mobile()) {<button class="backdrop" aria-label="Đóng điều hướng" (click)="mobile.set(false)"></button>}
 <div class="workspace"><header class="topbar"><div class="topbar-left"><button mat-icon-button class="mobile-menu" aria-label="Mở điều hướng" (click)="mobile.set(!mobile())"><app-icon name="menu"/></button><span class="workspace-caption">Không gian cá nhân</span><span class="topbar-divider"></span><span class="muted">Quản lý tài chính, sống chủ động</span></div><div class="topbar-right"><button mat-icon-button aria-label="Thông báo" [matMenuTriggerFor]="notificationMenu" (click)="loadNotifications()" [matBadge]="unread() || null" matBadgeSize="small"><app-icon name="bell"/></button><span class="topbar-divider"></span><button class="avatar small-avatar" [matMenuTriggerFor]="userMenu" aria-label="Tài khoản">{{auth.user()?.name?.slice(0,1)}}</button></div></header>
 <main><router-outlet/></main><footer>Smart Expense <span>Được xây dựng cho những quyết định tài chính tốt hơn.</span><span>VND · Asia/Ho_Chi_Minh</span></footer></div></div>
 <mat-menu #userMenu="matMenu"><a mat-menu-item routerLink="/profile">Hồ sơ & bảo mật</a><button mat-menu-item (click)="auth.logout()">Đăng xuất</button></mat-menu>
 <mat-menu #notificationMenu="matMenu"><div class="notification-menu"><strong>Thông báo gần đây</strong>@for (n of notifications(); track n.id) {<button mat-menu-item (click)="read(n)">{{n.title}}</button>} @empty {<p class="muted">Bạn đã xem hết thông báo.</p>}<a mat-menu-item routerLink="/notifications">Xem tất cả thông báo</a></div></mat-menu>
 ` })
export class Layout implements OnInit {
 auth = inject(Auth); private api = inject(Api); private ui = inject(Ui); private destroy = inject(DestroyRef);
 mobile = signal(false); unread = signal(0); notifications = signal<any[]>([]);
 navigation = [{ path: '/dashboard', label: 'Tổng quan', icon: 'grid' }, { path: '/transactions', label: 'Giao dịch', icon: 'swap' }, { path: '/accounts', label: 'Tài khoản tiền', icon: 'wallet' }, { path: '/budgets', label: 'Ngân sách', icon: 'chart' }, { path: '/groups', label: 'Chi tiêu nhóm', icon: 'users' }, { path: '/saving-goals', label: 'Mục tiêu tiết kiệm', icon: 'target' }, { path: '/recurring-transactions', label: 'Giao dịch định kỳ', icon: 'repeat' }, { path: '/reports', label: 'Báo cáo', icon: 'file' }, { path: '/alerts', label: 'Cảnh báo', icon: 'alert' }, { path: '/categories', label: 'Danh mục', icon: 'tag' }];
 ngOnInit() {
   this.loadNotifications(); const controller = new AbortController(); let retry: ReturnType<typeof setTimeout>; let stopped = false;
   const connect = async () => {
     try {
       const res = await fetch('/api/v1/notifications/stream', { headers: { Authorization: `Bearer ${this.auth.accessToken()}` }, signal: controller.signal });
       if (res.status === 401) { await new Promise<void>((resolve, reject) => this.auth.refresh().subscribe({ next: () => resolve(), error: reject })); throw new Error('reconnect'); }
       if (!res.ok || !res.body) throw new Error('stream');
       const reader = res.body.getReader(); const decoder = new TextDecoder(); let pending = '';
       while (!stopped) { const { value, done } = await reader.read(); if (done) break; pending += decoder.decode(value, { stream: true }); let end: number;
         while ((end = pending.indexOf('\n\n')) >= 0) { const chunk = pending.slice(0, end); pending = pending.slice(end + 2); const line = chunk.split('\n').find(s => s.startsWith('data: ')); if (line) { try { this.unread.set(JSON.parse(line.slice(6)).unread || 0); } catch {} } }
       }
     } catch {} finally { if (!stopped) retry = setTimeout(connect, 15000); }
   };
   connect(); this.destroy.onDestroy(() => { stopped = true; controller.abort(); clearTimeout(retry); });
 }
 loadNotifications() { this.api.get<Page>('notifications', { limit: 5 }).subscribe({ next: p => { this.notifications.set(p.items); }, error: () => {} }); }
 read(n: any) { this.api.patch(`notifications/${n.id}/read`, { read: true }).subscribe({ next: () => { this.unread.update(v => Math.max(0, v - 1)); this.ui.success(n.message); }, error: e => this.ui.error(e) }); }
}
