import { Injectable } from '@angular/core';
import { Field, FormSpec } from '../../shared/form-dialog';
import { labels } from '../../shared/ui';
import { localDate } from '../../core/api';
export const catalog: Record<string, { title: string; subtitle: string; singular: string; icon: string; card?: boolean; create?: boolean }> = {
 accounts: { title: 'Tài khoản tiền', subtitle: 'Mỗi tài khoản một mục đích. Mọi số dư trong cùng một nơi.', singular: 'tài khoản', icon: 'wallet', card: true, create: true },
 categories: { title: 'Danh mục', subtitle: 'Sắp xếp dòng tiền theo cách phù hợp với cuộc sống của bạn.', singular: 'danh mục', icon: 'tag', create: true },
 budgets: { title: 'Ngân sách', subtitle: 'Đặt giới hạn hôm nay, an tâm cho những kế hoạch ngày mai.', singular: 'ngân sách', icon: 'chart', card: true, create: true },
 'saving-goals': { title: 'Mục tiêu tiết kiệm', subtitle: 'Biến dự định thành kế hoạch. Tích lũy từng bước, chạm tới ước mơ.', singular: 'mục tiêu', icon: 'target', card: true, create: true },
 'recurring-transactions': { title: 'Giao dịch định kỳ', subtitle: 'Không bỏ lỡ tiền nhà, hóa đơn và những khoản thu đều đặn.', singular: 'lịch định kỳ', icon: 'repeat', create: true },
 alerts: { title: 'Cảnh báo tài chính', subtitle: 'Phát hiện sớm, điều chỉnh kịp thời. Bạn luôn là người quyết định.', singular: 'cảnh báo', icon: 'alert' },
 notifications: { title: 'Trung tâm thông báo', subtitle: 'Những cập nhật mới nhất về tài chính và nhóm của bạn.', singular: 'thông báo', icon: 'bell' }
};
@Injectable({ providedIn: 'root' })
export class CatalogForms {
 spec(feature: string, refs: { accounts: any[]; categories: any[]; groups: any[] }, item?: any): FormSpec {
   const field = (key: string, label: string, required = true, type?: string): Field => ({ key, label, required, type, value: item?.[key] ?? '' });
   const select = (key: string, label: string, values: string[], value?: string): Field => ({ ...field(key, label), value: item?.[key] || value || values[0], options: values.map(value => ({ value, label: labels[value] || value })) });
   const account: Field = { ...field('accountId', 'Tài khoản tiền'), options: refs.accounts.filter(a => a.status !== 'CLOSED').map(a => ({ value: a.id, label: a.name })) };
   const category: Field = { ...field('categoryId', 'Danh mục', false), options: refs.categories.filter(c => c.active).map(c => ({ value: c.id, label: `${c.name} · ${labels[c.type]}` })) };
   let fields: Field[] = [];
   switch (feature) {
     case 'accounts': fields = item ? [field('name', 'Tên tài khoản'), select('status', 'Trạng thái', ['ACTIVE', 'HIDDEN', 'CLOSED']), field('color', 'Màu sắc', false, 'color'), field('description', 'Ghi chú', false)] : [field('name', 'Tên tài khoản'), select('type', 'Loại tài khoản', ['CASH', 'BANK', 'EWALLET', 'SAVINGS', 'CREDIT_CARD']), { ...field('initialBalance', 'Số dư ban đầu (VNĐ)', true, 'number'), min: 0, value: '0' }, { key: 'overdraft', label: 'Cho phép thấu chi (số dư âm)', type: 'checkbox' }, { key: 'color', label: 'Màu sắc', type: 'color', value: '#16a34a' }, field('description', 'Ghi chú', false)]; break;
     case 'categories': fields = item ? [field('name', 'Tên danh mục'), { key: 'active', label: 'Đang sử dụng', type: 'checkbox', value: item.active }, field('color', 'Màu sắc', false, 'color')] : [field('name', 'Tên danh mục'), select('type', 'Loại danh mục', ['EXPENSE', 'INCOME']), { ...field('parentId', 'Danh mục cha', false), options: refs.categories.filter(c => c.active).map(c => ({ value: c.id, label: c.name })) }, { key: 'color', label: 'Màu sắc', type: 'color', value: '#16a34a' }]; break;
     case 'budgets': fields = [field('name', 'Tên ngân sách'), { ...field('amount', 'Hạn mức (VNĐ)', true, 'number'), value: item ? String(item.amount).split('.')[0] : '' }, ...(!item ? [{ ...field('startDate', 'Từ ngày', true, 'date'), value: localDate().slice(0, 7) + '-01' }, { ...field('endDate', 'Đến ngày', true, 'date'), value: this.monthEnd() }, category, { ...field('groupId', 'Ngân sách nhóm (tùy chọn)', false), options: refs.groups.filter(g => g.role !== 'MEMBER').map(g => ({ value: g.id, label: g.name })) }] : []), { key: 'thresholdText', label: 'Ngưỡng cảnh báo (%)', required: true, value: (item?.thresholds || [50, 80, 100, 120]).join(', '), hint: 'Các số cách nhau bằng dấu phẩy, ví dụ: 50, 80, 100, 120' }]; break;
     case 'saving-goals': fields = [field('name', 'Tên mục tiêu'), { ...field('targetAmount', 'Số tiền mục tiêu (VNĐ)', true, 'number'), value: item ? String(item.targetAmount).split('.')[0] : '' }, field('targetDate', 'Ngày mong muốn hoàn thành', true, 'date'), select('priority', 'Mức ưu tiên', ['LOW', 'MEDIUM', 'HIGH'], 'MEDIUM')]; break;
     case 'recurring-transactions': fields = [account, select('type', 'Loại giao dịch', ['EXPENSE', 'INCOME']), category, field('amount', 'Số tiền (VNĐ)', true, 'number'), field('description', 'Mô tả'), { ...field('startDate', 'Ngày bắt đầu', true, 'date'), value: localDate() }, field('endDate', 'Ngày kết thúc', false, 'date'), select('frequency', 'Chu kỳ', ['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'], 'MONTHLY'), { key: 'interval', label: 'Lặp lại sau số chu kỳ', type: 'number', required: true, value: '1', hint: 'Ví dụ: 2 và Hàng tuần = mỗi 2 tuần' }]; break;
   }
   return { title: `${item ? 'Chỉnh sửa' : 'Thêm'} ${catalog[feature].singular}`, fields };
 }
 prepare(feature: string, data: any) {
   if (feature === 'budgets') { data.thresholds = data.thresholdText.split(',').map((v: string) => Number(v.trim())); delete data.thresholdText; }
   if (data.interval) data.interval = Number(data.interval);
   return data;
 }
 private monthEnd() { const d = new Date(localDate() + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + 1, 0); return d.toISOString().slice(0, 10); }
}
