import Decimal from 'decimal.js';
import { BadRequestException } from '@nestjs/common';
Decimal.set({ precision: 40, rounding: Decimal.ROUND_HALF_UP });
export const dec = (value: Decimal.Value) => new Decimal(value);
export function vnd(value: string, positive = true): string {
  if (!/^\d{1,16}(\.\d{1,2})?$/.test(value)) throw new BadRequestException('Số tiền không hợp lệ.');
  const d = dec(value);
  if (!d.isInteger() || (positive ? d.lte(0) : d.lt(0)) || d.gt('9999999999999999')) throw new BadRequestException('VND phải là số nguyên hợp lệ, lớn hơn 0 (số dư ban đầu cho phép 0).');
  return d.toFixed(2);
}
export function nextOccurrence(date: string, frequency: string, interval = 1, anchorDay?: number): string {
  const d = new Date(date + 'T00:00:00Z');
  if (frequency === 'DAILY' || frequency === 'WEEKLY') d.setUTCDate(d.getUTCDate() + interval * (frequency === 'WEEKLY' ? 7 : 1));
  else {
    const day = anchorDay || d.getUTCDate();
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() + interval * (frequency === 'YEARLY' ? 12 : 1));
    const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
    d.setUTCDate(Math.min(day, last));
  }
  return d.toISOString().slice(0, 10);
}
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
export function budgetProgress(amount: string, spent: string, start: string, end: string, now = today()) {
  const days = (a: string, b: string) => Math.floor((Date.parse(b) - Date.parse(a)) / 86400000) + 1;
  const totalDays = days(start, end);
  const elapsedDays = now < start ? 0 : Math.min(totalDays, days(start, now));
  const average = elapsedDays ? dec(spent).div(elapsedDays) : dec(0);
  const percent = dec(spent).div(amount).mul(100);
  return { spent: dec(spent).toFixed(2), remaining: dec(amount).minus(spent).toFixed(2), percent: percent.toDecimalPlaces(2).toNumber(), averageDailySpending: average.toFixed(2), projectedSpending: average.mul(totalDays).toFixed(2), estimatedRemainingDays: average.gt(0) ? Decimal.max(0, dec(amount).minus(spent).div(average)).floor().toNumber() : null, status: percent.gte(120) ? 'CRITICAL' : percent.gte(100) ? 'EXCEEDED' : percent.gte(80) ? 'WARNING' : 'ON_TRACK', totalDays, elapsedDays, forecastDisclaimer: 'Dự đoán theo tốc độ chi tiêu hiện tại, không phải kết quả chắc chắn.' };
}
export function splitExpense(amount: string, method: string, parts: { userId: string; value?: string }[]) {
  const total = dec(vnd(amount));
  if (!parts.length || new Set(parts.map(p => p.userId)).size !== parts.length) throw new BadRequestException('Danh sách thành viên trùng hoặc rỗng.');
  const weights = parts.map(p => method === 'EQUAL' ? dec(1) : dec(p.value || '0'));
  if (weights.some(w => !w.isFinite() || w.lte(0))) throw new BadRequestException('Tỷ lệ/phần chia phải lớn hơn 0.');
  const sum = weights.reduce((a, b) => a.plus(b), dec(0));
  if (method === 'EXACT' && (!sum.eq(total) || weights.some(w => !w.isInteger()))) throw new BadRequestException('Tổng chia chính xác phải bằng tổng hóa đơn và nguyên VND.');
  if (method === 'PERCENTAGE' && !sum.eq(100)) throw new BadRequestException('Tổng phần trăm phải bằng 100.');
  const raw = weights.map(w => method === 'EXACT' ? w : total.mul(w).div(sum));
  const values = raw.map(v => v.floor());
  let remainder = total.minus(values.reduce((a, b) => a.plus(b), dec(0))).toNumber();
  const order = raw.map((v, i) => ({ i, fraction: v.minus(values[i]) })).sort((a, b) => b.fraction.comparedTo(a.fraction) || a.i - b.i);
  for (const p of order) { if (remainder-- <= 0) break; values[p.i] = values[p.i].plus(1); }
  return parts.map((p, i) => ({ userId: p.userId, amount: values[i].toFixed(2) }));
}
