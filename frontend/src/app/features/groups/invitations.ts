import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { Api } from '../../core/api';
import { Icon, Ui } from '../../shared/ui';
@Component({ standalone: true, imports: [MatButtonModule, Icon], template: '<section class="panel invitation-panel"><span class="icon-tile large-tile green-tile"><app-icon name="users"/></span><h1>Bạn được mời vào nhóm</h1><p>Chấp nhận lời mời để cùng chia chi phí và theo dõi công nợ. Email tài khoản hiện tại phải trùng email được mời.</p><div class="heading-actions"><button mat-stroked-button [disabled]="busy()" (click)="respond(false)">Từ chối</button><button mat-flat-button [disabled]="busy()" (click)="respond(true)">Tham gia nhóm</button></div></section>' })
export class InvitationsPage {
 private api = inject(Api); private ui = inject(Ui); private router = inject(Router); busy = signal(false);
 respond(accept: boolean) { const token = new URLSearchParams(location.hash.slice(1)).get('token'); if (!token) { this.ui.success('Liên kết lời mời thiếu token. Hãy mở lại liên kết từ người mời.'); return; } this.busy.set(true); this.api.post('groups/invitations/respond', { token, accept }).subscribe({ next: r => { this.ui.success(accept ? 'Đã tham gia nhóm.' : 'Đã từ chối lời mời.'); this.router.navigateByUrl(accept ? `/groups/${r.groupId}` : '/groups'); }, error: e => { this.busy.set(false); this.ui.error(e); } }); }
}
