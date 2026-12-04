import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { Api, errorMessage } from '../../core/api';
import { Icon, LabelPipe, State, Ui } from '../../shared/ui';
import { FormDialog } from '../../shared/form-dialog';
@Component({ standalone: true, imports: [RouterLink, MatButtonModule, Icon, LabelPipe, State], template: `
 <div class="page-heading"><div><div class="eyebrow">CHIA SẺ CHI PHÍ, NHÂN ĐÔI TRẢI NGHIỆM</div><h1>Chi tiêu nhóm<span class="heading-dot">.</span></h1><p>Gia đình, bạn bè hay những chuyến đi. Mọi khoản chia đều rõ ràng.</p></div><button mat-flat-button (click)="create()"><app-icon name="plus"/>Tạo nhóm</button></div>
 <div class="info-banner"><app-icon name="users"/><span>Có lời mời tham gia? Mở liên kết lời mời bằng đúng tài khoản email được mời để chấp nhận.</span></div>
 @if (loading() || error()) {<app-state [loading]="loading()" [error]="error()"/>@if (error()) {<button mat-button (click)="load()">Thử lại</button>}} @else {<section class="resource-grid">@for (g of groups(); track g.id) {<article class="panel group-card"><div class="panel-heading"><span class="icon-tile large-tile green-tile"><app-icon name="users"/></span><span class="badge">{{g.role | label}}</span></div><h2>{{g.name}}</h2><p class="muted">{{g.description || 'Cùng quản lý những khoản chi chung.'}}</p><div class="row-between"><span>{{g.memberCount}} thành viên</span><span class="badge" [class.warning-badge]="g.closed">{{g.closed ? 'Đã đóng' : 'Đang hoạt động'}}</span></div><a mat-stroked-button [routerLink]="['/groups',g.id]" class="full">Mở không gian nhóm</a></article>} @empty {<article class="panel"><app-state text="Tạo nhóm đầu tiên để chia chi phí và theo dõi công nợ cùng nhau."/></article>}</section>}
 ` })
export class GroupsPage implements OnInit {
 private api = inject(Api); private ui = inject(Ui); private dialog = inject(MatDialog); groups = signal<any[]>([]); loading = signal(true); error = signal('');
 ngOnInit() { this.load(); }
 load() { this.loading.set(true); this.error.set(''); this.api.get<any[]>('groups').subscribe({ next: g => { this.groups.set(g); this.loading.set(false); }, error: e => { this.error.set(errorMessage(e)); this.loading.set(false); } }); }
 create() { this.dialog.open(FormDialog, { width: '520px', data: { title: 'Tạo không gian chi tiêu chung', fields: [{ key: 'name', label: 'Tên nhóm', required: true }, { key: 'description', label: 'Mô tả', type: 'textarea' }, { key: 'approvalRequired', label: 'Yêu cầu phê duyệt khoản chi của thành viên', type: 'checkbox' }, { key: 'spendingLimit', label: 'Giới hạn mỗi hóa đơn (VNĐ)', type: 'number' }] } }).afterClosed().subscribe(d => { if (d) this.api.post('groups', d).subscribe({ next: () => { this.ui.success('Đã tạo nhóm.'); this.load(); }, error: e => this.ui.error(e) }); }); }
}
