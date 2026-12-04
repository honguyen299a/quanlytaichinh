import { BadRequestException, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Account, RecurringRule, SavingGoal, Transaction } from '../../database/entities';
import { today, dec } from '../../common/money';
import { TransactionQuery } from '../finance/finance.dto';
import { FinanceService } from '../finance/finance.service';
import { PlanningService } from '../planning/planning.service';
@Injectable()
export class ReportsService {
 constructor(private db: DataSource, private finance: FinanceService, private planning: PlanningService) {}
 async overview(userId: string, q: TransactionQuery) {
   const date = today(); const from = q.from || date.slice(0, 7) + '-01'; const to = q.to || date;
   if (from > to) throw new BadRequestException('Khoảng thời gian không hợp lệ.');
   const query = this.finance.queryTransactions(userId, { ...q, from, to }).orderBy();
   const totals = await query.clone().select("COALESCE(SUM(CASE WHEN t.type = 'INCOME' THEN t.amount ELSE 0 END), 0)", 'income').addSelect("COALESCE(SUM(CASE WHEN t.type = 'EXPENSE' THEN t.amount WHEN t.type = 'REFUND' THEN -t.amount ELSE 0 END), 0)", 'expense').getRawOne();
   const byCategory = await query.clone().andWhere("t.type IN ('EXPENSE','REFUND')").select('category.name', 'name').addSelect('t.categoryId', 'id').addSelect("SUM(CASE WHEN t.type = 'REFUND' THEN -t.amount ELSE t.amount END)", 'amount').groupBy('t.categoryId').addGroupBy('category.name').getRawMany();
   byCategory.sort((a, b) => dec(b.amount).comparedTo(a.amount));
   const daily = await query.clone().select('t.date', 'date').addSelect("SUM(CASE WHEN t.type = 'INCOME' THEN t.amount ELSE 0 END)", 'income').addSelect("SUM(CASE WHEN t.type = 'EXPENSE' THEN t.amount WHEN t.type = 'REFUND' THEN -t.amount ELSE 0 END)", 'expense').groupBy('t.date').orderBy('t.date', 'ASC').getRawMany();
   const historyStart = new Date(date.slice(0, 7) + '-01T00:00:00Z'); historyStart.setUTCMonth(historyStart.getUTCMonth() - 5);
   const monthly = await this.finance.queryTransactions(userId,{...q,from:historyStart.toISOString().slice(0,10),to:date}).orderBy().select("DATE_FORMAT(t.date, '%Y-%m')", 'month').addSelect("SUM(CASE WHEN t.type = 'INCOME' THEN t.amount ELSE 0 END)", 'income').addSelect("SUM(CASE WHEN t.type = 'EXPENSE' THEN t.amount WHEN t.type = 'REFUND' THEN -t.amount ELSE 0 END)", 'expense').groupBy('month').orderBy('month', 'ASC').getRawMany();
   const accounts = await this.finance.accounts(userId); const goals = await this.planning.goals(userId); const budgets = await this.planning.budgets(userId);
   const balance = accounts.reduce((s, a) => s.plus(a.balance), dec(0)); const savings = goals.reduce((s, g) => s.plus(g.currentAmount), dec(0));
   const net = dec(totals.income).minus(totals.expense);
   const prevDate = new Date(date.slice(0, 7) + '-01T00:00:00Z'); prevDate.setUTCMonth(prevDate.getUTCMonth() - 1);
   const prev = monthly.find(r => r.month === prevDate.toISOString().slice(0, 7)); const current = monthly.find(r => r.month === date.slice(0, 7));
   const insights: string[] = [];
   if (prev && dec(prev.expense).gt(0) && current) insights.push(`Chi tiêu tháng này thay đổi ${dec(current.expense).minus(prev.expense).div(prev.expense).mul(100).toFixed(1)}% so với toàn bộ tháng trước.`);
   const days = Math.floor((Date.parse(to) - Date.parse(from)) / 86400000) + 1;
   insights.push(`Trung bình chi tiêu ${dec(totals.expense).div(days).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} VNĐ/ngày trong khoảng đã chọn.`);
   for (const b of budgets.filter(b => b.active && b.startDate <= date && b.endDate >= date && !b.groupId && b.progress.percent >= 80)) insights.push(`${b.name} đã sử dụng ${b.progress.percent}% ngân sách.`);
   return { from, to, balance: balance.toFixed(2), savings: savings.toFixed(2), income: dec(totals.income).toFixed(2), expense: dec(totals.expense).toFixed(2), netCashFlow: net.toFixed(2), savingRate: dec(totals.income).gt(0) ? net.div(totals.income).mul(100).toFixed(1) : '0.0', monthly, daily, byCategory, accounts, budgets, goals, insights, recentTransactions: (await this.finance.transactions(userId, { page: 1, limit: 6, order: 'DESC' })).items, upcomingRecurring: await this.db.manager.find(RecurringRule, { where: { userId, active: true }, order: { nextDate: 'ASC' }, take: 5 }) };
 }
}
