import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Account, Transaction, User, SystemSetting } from '../../database/entities';
import { dec } from '../../common/money';
import { PlanningService } from '../planning/planning.service';

@Injectable()
export class AnomalyService {
  constructor(private db: DataSource, private planning: PlanningService) {}
  async analyze(id: string) {
    const t = await this.db.manager.findOneBy(Transaction, { id, deleted: false }); if (!t) return;
    const u = await this.db.manager.findOneByOrFail(User, { id: t.userId });
    const settings = await this.db.manager.findOneBy(SystemSetting, { key: 'anomaly' });
    const config = (settings?.value || {}) as { spikeMultiplier?: number; categoryMultiplier?: number; largeTransaction?: string; lowBalance?: string };
    const alerts: { type: string; severity: string; description: string; key: string }[] = [];
    const push = (type: string, severity: string, description: string, key = id) => alerts.push({ type, severity, description, key });
    if (t.type === 'EXPENSE') {
      const large = u.preferences?.largeTransaction || config.largeTransaction || '5000000';
      if (dec(t.amount).gte(large)) push('LARGE_TRANSACTION', 'HIGH', `Chi tiêu ${t.description} trị giá ${t.amount} VNĐ vượt ngưỡng cá nhân.`);
      const duplicate = await this.db.getRepository(Transaction).createQueryBuilder('x').where('x.userId = :userId AND x.accountId = :accountId AND x.amount = :amount AND x.date = :date AND x.type = :type AND x.deleted = false AND x.id != :id', t).andWhere('ABS(TIMESTAMPDIFF(SECOND, x.createdAt, :createdAt)) <= 300', { createdAt: t.createdAt }).andWhere('(x.merchant = :merchant AND :merchant != :empty OR x.description = :description)', { merchant: t.merchant, empty: '', description: t.description }).getOne();
      if (duplicate) push('DUPLICATE_TRANSACTION', 'MEDIUM', 'Có hai giao dịch tương tự trong 5 phút. Hãy kiểm tra; hệ thống không tự xóa.', [id, duplicate.id].sort().join('-'));
      const date = new Date(t.date + 'T00:00:00Z'); const prior = new Date(date); prior.setUTCDate(prior.getUTCDate() - 30);
      const sums = await this.db.getRepository(Transaction).createQueryBuilder('x').where('x.userId = :userId AND x.type = :type AND x.deleted = false AND x.date BETWEEN :from AND :to', { userId: t.userId, type: 'EXPENSE', from: prior.toISOString().slice(0, 10), to: t.date }).select('x.date', 'date').addSelect('SUM(x.amount)', 'amount').groupBy('x.date').getRawMany();
      const history = sums.filter(s => s.date < t.date); const totalPrior = history.reduce((s, r) => s.plus(r.amount), dec(0));
      const dayTotal = dec(sums.find(s => s.date === t.date)?.amount || 0);
      if (history.length >= 7 && dayTotal.gt(totalPrior.div(30).mul(config.spikeMultiplier || 3))) push('SPENDING_SPIKE', 'HIGH', 'Chi tiêu ngày tăng mạnh so với trung bình 30 ngày trước.', `${t.userId}-${t.date}`);
      if (t.categoryId) {
        const monthStart = t.date.slice(0, 7) + '-01'; const prevStart = new Date(monthStart + 'T00:00:00Z'); prevStart.setUTCMonth(prevStart.getUTCMonth() - 1);
        const rows = await this.db.getRepository(Transaction).createQueryBuilder('x').where('x.userId = :userId AND x.categoryId = :categoryId AND x.type = :type AND x.deleted = false AND x.date BETWEEN :from AND :to', { userId: t.userId, categoryId: t.categoryId, type: 'EXPENSE', from: prevStart.toISOString().slice(0, 10), to: t.date }).select("DATE_FORMAT(x.date, '%Y-%m')", 'month').addSelect('SUM(x.amount)', 'amount').groupBy('month').getRawMany();
        const previous = dec(rows.find(r => r.month === prevStart.toISOString().slice(0, 7))?.amount || 0); const current = dec(rows.find(r => r.month === t.date.slice(0, 7))?.amount || 0);
        if (previous.gt(0) && current.gt(previous.mul(config.categoryMultiplier || 1.5))) push('CATEGORY_INCREASE', 'MEDIUM', 'Chi tiêu danh mục tăng mạnh so với tháng trước.', `${t.userId}-${t.categoryId}-${t.date.slice(0, 7)}`);
      }
    }
    const account = await this.db.manager.findOneBy(Account, { id: t.accountId });
    if (account && dec(account.balance).lt(u.preferences?.lowBalance || config.lowBalance || '100000')) push('LOW_BALANCE', 'MEDIUM', `Tài khoản ${account.name} dưới ngưỡng số dư cảnh báo.`, `${t.userId}-${account.id}-${t.date}`);
    for (const a of alerts) await this.planning.createAlert(t.userId, a.type, a.severity, a.description, `${a.type}-${a.key}`, { transactionId: id });
    await this.db.manager.update(Transaction, { id }, { analyzedAt: new Date() });
  }
}
