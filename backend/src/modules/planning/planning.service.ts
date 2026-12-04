import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { Account, Alert, Budget, GoalContribution, GroupExpense, GroupMember, Notification, RecurringExecution, RecurringRule, SavingGoal, Transaction, User, SystemSetting } from '../../database/entities';
import { budgetProgress, dec, nextOccurrence, today, vnd } from '../../common/money';
import { audit } from '../../common/audit';
import { PageQuery, pageResult } from '../../common/http';
import { FinanceService } from '../finance/finance.service';
import { AlertPatchDto, BudgetDto, BudgetPatchDto, ContributionDto, GoalDto, GoalPatchDto, RecurringDto } from './planning.dto';
import { NotificationTemplate } from '../../common/notification-templates';

export async function notify(em: EntityManager, userId: string, title: string, message: string, type: string, dedupeKey: string) {
  const user = await em.findOneBy(User, { id: userId });
  const templates = await em.findOneBy(SystemSetting, { key: 'notificationTemplates' });
  const template = (templates?.value as NotificationTemplate[] | undefined)?.find(t => t.type === type);
  if (template) {
    const context: Record<string,string> = { title, message };
    const render = (value: string) => value.replace(/\{\{(title|message)\}\}/g, (_, key: string) => context[key]);
    title = render(template.title).slice(0, 150); message = render(template.message);
  }
  // UNIQUE dedupeKey handles retries and multiple scheduler instances.
  await em.getRepository(Notification).createQueryBuilder().insert().values({ userId, title, message, type, dedupeKey, emailRequired: !!user?.preferences?.email }).orIgnore().execute();
}

@Injectable()
export class PlanningService {
  constructor(private db: DataSource, private finance: FinanceService) {}
  async budgetAccess(em: EntityManager, userId: string, b: Budget, write = false) {
    if (!b.groupId) { if (b.userId !== userId) throw new NotFoundException('Không tìm thấy ngân sách.'); return; }
    const member = await em.findOneBy(GroupMember, { groupId: b.groupId, userId, active: true });
    if (!member || (write && member.role === 'MEMBER')) throw new ForbiddenException('Không đủ quyền quản lý ngân sách nhóm.');
  }
  async budgets(userId: string) {
    const groups = await this.db.manager.findBy(GroupMember, { userId, active: true });
    const b = this.db.getRepository(Budget).createQueryBuilder('b').where('(b.userId = :userId AND b.groupId IS NULL)', { userId });
    if (groups.length) b.orWhere('b.groupId IN (:...ids)', { ids: groups.map(g => g.groupId) });
    const items = await b.orderBy('b.startDate', 'DESC').take(100).getMany();
    return Promise.all(items.map(async item => ({ ...item, progress: await this.progress(item) })));
  }
  async budget(userId: string, id: string) {
    const b = await this.db.manager.findOneBy(Budget, { id }); if (!b) throw new NotFoundException('Không tìm thấy ngân sách.');
    await this.budgetAccess(this.db.manager, userId, b); return { ...b, progress: await this.progress(b) };
  }
  async progress(b: Budget, em = this.db.manager) {
    let spent = dec(0);
    if (b.groupId) {
      const query = em.getRepository(GroupExpense).createQueryBuilder('t').where('t.groupId = :groupId AND t.status = :status AND t.date BETWEEN :start AND :end', { groupId: b.groupId, status: 'APPROVED', start: b.startDate, end: b.endDate });
      if (b.categoryId) query.andWhere('t.categoryId = :categoryId', { categoryId: b.categoryId });
      const row = await query.select('COALESCE(SUM(t.amount), 0)', 'spent').getRawOne(); spent = dec(row.spent);
    } else {
      const query = em.getRepository(Transaction).createQueryBuilder('t').where('t.userId = :userId AND t.deleted = false AND t.date BETWEEN :start AND :end', { userId: b.userId, start: b.startDate, end: b.endDate });
      if (b.categoryId) query.andWhere('t.categoryId = :categoryId', { categoryId: b.categoryId });
      const row = await query.select("COALESCE(SUM(CASE WHEN t.type = 'EXPENSE' THEN t.amount WHEN t.type = 'REFUND' THEN -t.amount ELSE 0 END), 0)", 'spent').getRawOne(); spent = dec(row.spent);
    }
    return budgetProgress(b.amount, spent.toFixed(2), b.startDate, b.endDate);
  }
  async createBudget(userId: string, d: BudgetDto) {
    if (d.endDate < d.startDate) throw new BadRequestException('Ngày kết thúc phải sau ngày bắt đầu.');
    return this.db.transaction(async em => {
      const defaults = await em.findOneBy(SystemSetting, { key: 'budgetThresholds' });
      const b = em.create(Budget, { ...d, userId, amount: vnd(d.amount), thresholds: [...new Set(d.thresholds || (defaults?.value as number[]) || [50, 80, 100, 120])].sort((a, b) => a - b) });
      await this.budgetAccess(em, userId, b, true); await this.finance.validateCategory(em, userId, d.categoryId, 'EXPENSE');
      await em.save(b); await audit(em, userId, 'CREATE_BUDGET', 'Budget', b.id, null, b); return b;
    });
  }
  async patchBudget(userId: string, id: string, d: BudgetPatchDto) {
    return this.db.transaction(async em => {
      const b = await em.findOne(Budget, { where: { id }, lock: { mode: 'pessimistic_write' } });
      if (!b) throw new NotFoundException('Không tìm thấy ngân sách.'); await this.budgetAccess(em, userId, b, true);
      if (d.groupId && d.groupId !== b.groupId) throw new BadRequestException('Không thể thay đổi phạm vi nhóm của ngân sách.');
      if (d.startDate && d.startDate !== b.startDate || d.endDate && d.endDate !== b.endDate) throw new BadRequestException('Tạo ngân sách mới cho kỳ mới để bảo toàn lịch sử cảnh báo.');
      await this.finance.validateCategory(em, userId, d.categoryId, 'EXPENSE');
      const before = { ...b }; Object.assign(b, d); if (d.amount) b.amount = vnd(d.amount);
      await em.save(b); await audit(em, userId, 'UPDATE_BUDGET', 'Budget', id, before, b); return b;
    });
  }
  async monitorBudgets() {
    const all = await this.db.getRepository(Budget).createQueryBuilder('b').where('b.active = true AND b.startDate <= :today AND b.endDate >= :today', { today: today() }).getMany();
    for (const b of all) {
      const p = await this.progress(b);
      const recipients = b.groupId ? (await this.db.manager.findBy(GroupMember, { groupId: b.groupId, active: true })).filter(m => m.role !== 'MEMBER').map(m => m.userId) : [b.userId];
      for (const threshold of b.thresholds) if (p.percent >= threshold) for (const userId of recipients) {
        const key = `budget-${b.id}-${threshold}-${userId}`;
        await this.createAlert(userId, 'BUDGET_THRESHOLD', threshold >= 120 ? 'CRITICAL' : threshold >= 100 ? 'HIGH' : threshold >= 80 ? 'MEDIUM' : 'INFO', `${b.name} đã sử dụng ${p.percent}% ngân sách (ngưỡng ${threshold}%).`, key, { budgetId: b.id });
      }
    }
  }
  async createAlert(userId: string, type: string, severity: string, description: string, key: string, related: { budgetId?: string; transactionId?: string } = {}) {
    await this.db.transaction(async em => {
      const user = await em.findOneBy(User, { id: userId });
      const result = await em.getRepository(Alert).createQueryBuilder().insert().values({ userId, type, severity, description, dedupeKey: key, ...related, adminVisible: !!user?.preferences?.shareAlertsWithAdmin, history: [{ status: 'NEW', actor: userId, at: new Date().toISOString(), note: '' }] }).orIgnore().execute();
      if (result.raw.affectedRows) await notify(em, userId, 'Cảnh báo tài chính', description, type, key);
    });
  }
  async alerts(userId: string, q: PageQuery, admin = false) {
    const b = this.db.getRepository(Alert).createQueryBuilder('a').where(admin ? 'a.adminVisible = true' : 'a.userId = :userId', { userId });
    if(admin)b.innerJoin(User,'owner','owner.id = a.userId').andWhere("JSON_UNQUOTE(JSON_EXTRACT(owner.preferences, '$.shareAlertsWithAdmin')) = 'true'");
    if (q.search) b.andWhere('(a.description LIKE :s OR a.status = :s2)', { s: `%${q.search}%`, s2: q.search });
    const sort = q.sort === 'name' ? 'description' : ['description','severity','status','createdAt'].includes(q.sort || '') ? q.sort! : 'createdAt';
    const [items, total] = await b.orderBy(`a.${sort}`, q.order).skip((q.page - 1) * q.limit).take(q.limit).getManyAndCount();
    // Admin receives policy-allowed alert descriptions only, never private account/transaction details.
    return pageResult(items, total, q);
  }
  async patchAlert(userId: string, id: string, d: AlertPatchDto, admin = false) {
    return this.db.transaction(async em => {
      const a = await em.findOne(Alert, { where: admin ? { id, adminVisible: true } : { id, userId }, lock: { mode: 'pessimistic_write' } });
      if (!a) throw new NotFoundException('Không tìm thấy cảnh báo được phép truy cập.');
      if(admin&&!(await em.findOneBy(User,{id:a.userId}))?.preferences?.shareAlertsWithAdmin)throw new NotFoundException('Cảnh báo không còn được chia sẻ.');
      const transitions: Record<string, string[]> = { NEW: ['ACKNOWLEDGED', 'IGNORED'], ACKNOWLEDGED: ['INVESTIGATING', 'RESOLVED', 'IGNORED'], INVESTIGATING: ['RESOLVED', 'IGNORED'], RESOLVED: [], IGNORED: [] };
      if (!transitions[a.status]?.includes(d.status)) throw new BadRequestException('Chuyển trạng thái cảnh báo không hợp lệ.');
      const before = { ...a }; a.status = d.status; a.resolutionNote = d.note || '';
      a.history = [...(a.history || []), { status: d.status, actor: userId, at: new Date().toISOString(), note: d.note || '' }];
      await em.save(a); await audit(em, userId, 'UPDATE_ALERT', 'Alert', id, before, a); return a;
    });
  }
  async goals(userId: string) {
    const goals = await this.db.manager.find(SavingGoal, { where: { userId }, order: { targetDate: 'ASC' } });
    return goals.map(g => ({ ...g, percent: dec(g.currentAmount).div(g.targetAmount).mul(100).toNumber(), remaining: dec(g.targetAmount).minus(g.currentAmount).toFixed(2), monthlyRequired: dec(g.targetAmount).minus(g.currentAmount).div(Math.max(1, Math.ceil((Date.parse(g.targetDate) - Date.parse(today())) / (30 * 86400000)))).toFixed(2) }));
  }
  async createGoal(userId: string, d: GoalDto) {
    if (d.targetDate < today()) throw new BadRequestException('Ngày mục tiêu không được trong quá khứ.');
    return this.db.transaction(async em => { const g = await em.save(SavingGoal, em.create(SavingGoal, { ...d, userId, targetAmount: vnd(d.targetAmount) })); await audit(em, userId, 'CREATE_GOAL', 'SavingGoal', g.id, null, g); return g; });
  }
  async patchGoal(userId: string, id: string, d: GoalPatchDto) {
    return this.db.transaction(async em => {
      await this.finance.lockUser(em, userId); const g = await em.findOneBy(SavingGoal, { id, userId }); if (!g) throw new NotFoundException('Không tìm thấy mục tiêu.');
      if (d.targetAmount && dec(vnd(d.targetAmount)).lt(g.currentAmount)) throw new BadRequestException('Mục tiêu không thể thấp hơn tiền đang dành riêng.');
      const before = { ...g }; Object.assign(g, d); g.status = dec(g.currentAmount).gte(g.targetAmount) ? 'COMPLETED' : 'ACTIVE'; await em.save(g); await audit(em, userId, 'UPDATE_GOAL', 'SavingGoal', id, before, g); return g;
    });
  }
  async contribute(userId: string, id: string, d: ContributionDto, key: string) {
    this.finance.validateKey(key);
    const amount = vnd(d.amount);
    return this.db.transaction(async em => {
      await this.finance.lockUser(em, userId);
      const g = await em.findOne(SavingGoal, { where: { id, userId }, lock: { mode: 'pessimistic_write' } });
      if (!g) throw new NotFoundException('Không tìm thấy mục tiêu.');
      const old = await em.findOneBy(GoalContribution, { goalId: id, idempotencyKey: key });
      if (old) { if (old.accountId !== d.accountId || old.type !== d.type || !dec(old.amount).eq(amount)) throw new BadRequestException('Idempotency-Key đã dùng cho nội dung khác.'); return g; }
      const a = await em.findOne(Account, { where: { id: d.accountId, userId }, lock: { mode: 'pessimistic_write' } });
      if (!a || a.status === 'CLOSED') throw new BadRequestException('Tài khoản không khả dụng.');
      const delta = dec(amount).mul(d.type === 'DEPOSIT' ? 1 : -1);
      if (dec(g.currentAmount).plus(delta).lt(0)) throw new BadRequestException('Số tiền rút vượt tiền đã dành riêng.');
      if (!a.overdraft && dec(a.balance).minus(delta).lt(0)) throw new BadRequestException('Số dư tài khoản không đủ.');
      const before = { ...g }; g.currentAmount = dec(g.currentAmount).plus(delta).toFixed(2); a.balance = dec(a.balance).minus(delta).toFixed(2);
      g.status = dec(g.currentAmount).gte(g.targetAmount) ? 'COMPLETED' : 'ACTIVE';
      await em.save(a); await em.save(g);
      await em.save(GoalContribution, em.create(GoalContribution, { ...d, goalId: id, amount, idempotencyKey: key }));
      for (const pct of [25, 50, 75, 100]) if (dec(g.currentAmount).div(g.targetAmount).mul(100).gte(pct)) await notify(em, userId, 'Cột mốc tiết kiệm', `${g.name} đã đạt ${pct}% mục tiêu.`, 'GOAL_MILESTONE', `goal-${id}-${pct}`);
      await audit(em, userId, 'GOAL_CONTRIBUTION', 'SavingGoal', id, before, g); return g;
    });
  }
  async contributions(userId: string, id: string) { if (!await this.db.getRepository(SavingGoal).existsBy({ id, userId })) throw new NotFoundException(); return this.db.manager.find(GoalContribution, { where: { goalId: id }, order: { createdAt: 'DESC' }, take: 100 }); }
  async recurring(userId: string) { return this.db.manager.find(RecurringRule, { where: { userId }, order: { nextDate: 'ASC' } }); }
  async createRecurring(userId: string, d: RecurringDto) {
    if (d.endDate && d.endDate < d.startDate) throw new BadRequestException('Ngày kết thúc không hợp lệ.');
    return this.db.transaction(async em => {
      await this.finance.lockUser(em, userId); const a = await this.finance.account(userId, d.accountId, em);
      if (a.status === 'CLOSED') throw new BadRequestException('Tài khoản đã đóng.');
      await this.finance.validateCategory(em, userId, d.categoryId, d.type);
      const r = await em.save(RecurringRule, em.create(RecurringRule, { ...d, amount: vnd(d.amount), userId, nextDate: d.startDate }));
      await audit(em, userId, 'CREATE_RECURRING', 'RecurringRule', r.id, null, r); return r;
    });
  }
  async patchRecurring(userId: string, id: string, active: boolean) {
    return this.db.transaction(async em => {
      await this.finance.lockUser(em, userId); const r = await em.findOneBy(RecurringRule, { id, userId }); if (!r) throw new NotFoundException();
      r.active = active; await em.save(r); await audit(em, userId, 'UPDATE_RECURRING', 'RecurringRule', id, null, { active }); return r;
    });
  }
  async executeRecurring(id: string, dueDate: string) {
    const rule = await this.db.manager.findOneBy(RecurringRule, { id }); if (!rule) return;
    return this.db.transaction(async em => {
      await this.finance.lockUser(em, rule.userId);
      const r = await em.findOne(RecurringRule, { where: { id }, lock: { mode: 'pessimistic_write' } });
      if (!r || !r.active || r.nextDate !== dueDate || dueDate > today() || (r.endDate && dueDate > r.endDate)) return;
      if (await em.getRepository(RecurringExecution).existsBy({ ruleId: id, dueDate })) return;
      const t = await this.finance.createInManager(em, r.userId, { accountId: r.accountId, categoryId: r.categoryId || undefined, amount: r.amount, type: r.type, description: r.description, date: dueDate }, `recurring-${id}-${dueDate}`);
      await em.save(RecurringExecution, em.create(RecurringExecution, { ruleId: id, dueDate, transactionId: t.id }));
      r.nextDate = nextOccurrence(dueDate, r.frequency, r.interval, Number(r.startDate.slice(-2)));
      if (r.endDate && r.nextDate > r.endDate) r.active = false; await em.save(r);
      await notify(em, r.userId, 'Giao dịch định kỳ', `${r.description}: ${r.amount} VNĐ đã được ghi nhận.`, 'RECURRING', `recurring-${id}-${dueDate}`);
      return t;
    });
  }
}
