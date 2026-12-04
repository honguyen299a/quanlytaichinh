import { Component, Input, Pipe, PipeTransform, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule, MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { errorMessage } from '../core/api';
import { Injectable } from '@angular/core';
@Pipe({ name: 'money', standalone: true })
export class MoneyPipe implements PipeTransform {
 transform(v: unknown) {
  const value=String(v??'0');if(!/^-?\d+(\.\d+)?$/.test(value))return '—';
  const [whole,fraction='']=value.split('.');let rounded=BigInt(whole);
  if((fraction[0]||'0')>='5')rounded+=value.startsWith('-')?-1n:1n;
  return new Intl.NumberFormat('vi-VN').format(rounded)+' VNĐ';
 }
}
export const labels: Record<string, string> = { INCOME: 'Thu nhập', EXPENSE: 'Chi tiêu', TRANSFER: 'Chuyển tiền', REFUND: 'Hoàn tiền', ACTIVE: 'Đang hoạt động', HIDDEN: 'Đã ẩn', CLOSED: 'Đã đóng', CASH: 'Tiền mặt', BANK: 'Ngân hàng', EWALLET: 'Ví điện tử', SAVINGS: 'Tiết kiệm', CREDIT_CARD: 'Thẻ tín dụng', NEW: 'Mới', ACKNOWLEDGED: 'Đã tiếp nhận', INVESTIGATING: 'Đang xử lý', RESOLVED: 'Đã giải quyết', IGNORED: 'Đã bỏ qua', HIGH: 'Cao', MEDIUM: 'Trung bình', LOW: 'Thấp', INFO: 'Thông tin', CRITICAL: 'Nghiêm trọng', WARNING: 'Cảnh báo', EXCEEDED: 'Vượt ngân sách', ON_TRACK: 'Trong kế hoạch', OWNER: 'Chủ nhóm', ADMIN: 'Quản trị', MEMBER: 'Thành viên', USER: 'Người dùng', DAILY: 'Hàng ngày', WEEKLY: 'Hàng tuần', MONTHLY: 'Hàng tháng', YEARLY: 'Hàng năm', COMPLETED: 'Hoàn thành', SUBMITTED: 'Chờ xác nhận', DISPUTED: 'Tranh chấp', PENDING: 'Chờ duyệt', APPROVED: 'Đã duyệt', EQUAL: 'Chia đều', PERCENTAGE: 'Phần trăm', EXACT: 'Số tiền', SHARES: 'Theo phần' };
@Pipe({ name: 'label', standalone: true }) export class LabelPipe implements PipeTransform { transform(v: string) { return labels[v] || v; } }
@Component({ selector: 'app-icon', standalone: true, template: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path [attr.d]="paths[name] || paths[\'grid\']" /></svg>', styles: [':host{display:inline-flex;width:22px;height:22px;flex-shrink:0}svg{width:100%;height:100%}'] })
export class Icon {
 @Input() name = 'grid';
 paths: Record<string, string> = { grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z', wallet: 'M3 6h17v15H3z M3 6V3h14v3 M15 11h6v5h-6z', chart: 'M3 3v18h18 M7 15l4-6 4 3 5-8', swap: 'M3 7h17l-4-4 M21 17H4l4 4', target: 'M21 12a9 9 0 1 1-9-9 M17 3v4h4 M12 12l7-7 M16 12a4 4 0 1 1-4-4', users: 'M9 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M2 21v-2a7 7 0 0 1 14 0v2 M17 4a4 4 0 0 1 0 8 M19 15a6 6 0 0 1 3 6', bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4', plus: 'M12 5v14 M5 12h14', search: 'M21 21l-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0', settings: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M5 19l2-2 M17 7l2-2', alert: 'M12 3L1 21h22L12 3z M12 9v5 M12 17v1', repeat: 'M3 7h15l-3-3 M21 17H6l3 3 M3 7v5 M21 17v-5', tag: 'M3 3h8l10 10-8 8L3 11z M7 7h.01', shield: 'M12 2l9 4v6c0 5-9 10-9 10S3 17 3 12V6z M8 12l3 3 5-6', logout: 'M9 3H3v18h6 M9 12h12l-4-4 M21 12l-4 4', menu: 'M3 6h18 M3 12h18 M3 18h18', down: 'M7 10l5 5 5-5', calendar: 'M3 5h18v16H3z M3 10h18 M7 3v4 M17 3v4', download: 'M12 3v12 M7 10l5 5 5-5 M3 16v5h18v-5', check: 'M5 12l4 4L20 5', close: 'M6 6l12 12 M6 18L18 6', file: 'M4 3h10l6 6v12H4z M14 3v6h6 M8 13h8 M8 17h6', user: 'M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10 M3 22v-1a9 9 0 0 1 18 0v1', leaf: 'M20 3C7 2 2 8 5 15s15 4 15-12 M4 21L16 8', edit: 'M15 5l4 4 M3 21l5-1L21 7l-4-4L4 16z', trash: 'M3 6h18 M9 6V3h6v3 M5 6l1 15h12l1-15 M10 10v7 M14 10v7' };
}
@Component({ selector: 'app-state', standalone: true, imports: [MatButtonModule, Icon], template: `@if (loading) {<div class="skeleton-grid" aria-label="Đang tải"><div></div><div></div><div></div></div>} @else {<div class="state"><app-icon [name]="error ? 'alert' : 'leaf'"/><h3>{{error ? 'Chưa thể tải dữ liệu' : 'Bắt đầu từ những điều nhỏ'}}</h3><p>{{error || text}}</p></div>}` })
export class State { @Input() loading = false; @Input() error = ''; @Input() text = 'Chưa có dữ liệu. Thêm mục đầu tiên để bắt đầu theo dõi.'; }
@Component({ standalone: true, imports: [MatDialogModule, MatButtonModule], template: '<h2 mat-dialog-title>{{data.title}}</h2><mat-dialog-content><p>{{data.message}}</p></mat-dialog-content><mat-dialog-actions align="end"><button mat-button [mat-dialog-close]="false">Hủy</button><button mat-flat-button [mat-dialog-close]="true">Xác nhận</button></mat-dialog-actions>' })
export class ConfirmDialog { data = inject(MAT_DIALOG_DATA); }
@Injectable({ providedIn: 'root' }) export class Ui {
 private snack = inject(MatSnackBar); private dialog = inject(MatDialog);
 success(message = 'Đã lưu thay đổi.') { this.snack.open(message, 'Đóng', { duration: 3500 }); }
 error(e: any) { this.snack.open(errorMessage(e), 'Đóng', { duration: 7000 }); }
 confirm(title: string, message: string) { return this.dialog.open(ConfirmDialog, { data: { title, message }, width: '440px' }).afterClosed(); }
}
