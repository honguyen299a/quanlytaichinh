import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager, In, IsNull } from 'typeorm';
import { Account, Attachment, Category, RecurringExecution, Transaction, User, GoalContribution } from '../../database/entities';
import { audit } from '../../common/audit';
import { dec, today, vnd } from '../../common/money';
import { AccountDto, AccountPatchDto, CategoryDto, CategoryPatchDto, RefundDto, TransactionDto, TransactionPatchDto, TransactionQuery } from './finance.dto';
import { PageQuery, pageResult } from '../../common/http';
import { digest } from '../auth/auth.service';

@Injectable()
export class FinanceService {
  constructor(public db: DataSource) {}
  async lockUser(em: EntityManager, userId: string) {
    const user = await em.findOne(User, { where: { id: userId }, lock: { mode: 'pessimistic_write' } });
    if (!user || user.locked) throw new BadRequestException('Tài khoản không khả dụng.');
  }
  async accounts(userId: string) { return this.db.getRepository(Account).find({ where: { userId }, order: { createdAt: 'ASC' } }); }
  async account(userId: string, id: string, em = this.db.manager) {
    const a = await em.findOneBy(Account, { id, userId });
    if (!a) throw new NotFoundException('Không tìm thấy tài khoản tiền.');
    return a;
  }
  async createAccount(userId: string, d: AccountDto) {
    const balance = vnd(d.initialBalance, false);
    return this.db.transaction(async em => {
      await this.lockUser(em, userId);
      const a = await em.save(Account, em.create(Account, { ...d, userId, initialBalance: balance, balance }));
      await audit(em, userId, 'CREATE_ACCOUNT', 'Account', a.id, null, a);
      return a;
    });
  }
  async patchAccount(userId: string, id: string, d: AccountPatchDto) {
    return this.db.transaction(async em => {
      await this.lockUser(em, userId);
      const a = await this.account(userId, id, em); const before = { ...a };
      Object.assign(a, d); await em.save(a);
      await audit(em, userId, 'UPDATE_ACCOUNT', 'Account', id, before, a); return a;
    });
  }
  async deleteAccount(userId: string, id: string) {
    return this.db.transaction(async em => {
      await this.lockUser(em, userId);
      const a = await this.account(userId, id, em);
      if (await em.getRepository(Transaction).exists({ where: [{ accountId: id }, { destinationId: id }] }) || await em.getRepository(GoalContribution).existsBy({ accountId: id })) throw new ConflictException('Tài khoản đã có lịch sử tài chính. Hãy ẩn hoặc đóng tài khoản.');
      await em.remove(a); await audit(em, userId, 'DELETE_ACCOUNT', 'Account', id, a); return { message: 'Đã xóa tài khoản.' };
    });
  }
  async categories(userId: string) {
    return this.db.getRepository(Category).find({ where: [{ userId }, { userId: IsNull() }], order: { type: 'ASC', name: 'ASC' } });
  }
  async validateCategory(em: EntityManager, userId: string, id: string | null | undefined, type?: string) {
    if (!id) return;
    const c = await em.findOneBy(Category, { id });
    if (!c || (c.userId && c.userId !== userId) || !c.active || (type && c.type !== type)) throw new BadRequestException('Danh mục không hợp lệ hoặc không đúng loại giao dịch.');
  }
  async createCategory(userId: string | null, d: CategoryDto, actorId: string | null = userId) {
    return this.db.transaction(async em => {
      if (d.parentId) {
        const parent = await em.findOneBy(Category, { id: d.parentId });
        if (!parent || (parent.userId !== null && parent.userId !== userId) || parent.type !== d.type) throw new BadRequestException('Danh mục cha không hợp lệ.');
      }
      const c = await em.save(Category, em.create(Category, { ...d, userId }));
      await audit(em, actorId, 'CREATE_CATEGORY', 'Category', c.id, null, c); return c;
    });
  }
  async patchCategory(userId: string | null, id: string, d: CategoryPatchDto, actorId: string | null = userId) {
    return this.db.transaction(async em => {
      const c = await em.findOneBy(Category, { id, userId: userId === null ? IsNull() : userId });
      if (!c) throw new NotFoundException('Không tìm thấy danh mục có quyền sửa.');
      const before = { ...c }; Object.assign(c, d); await em.save(c);
      await audit(em, actorId, 'UPDATE_CATEGORY', 'Category', id, before, c); return c;
    });
  }
  private fingerprint(d: Record<string, unknown>) {
    return digest(JSON.stringify(Object.fromEntries(Object.keys(d).sort().map(k => [k, d[k] ?? null]))));
  }
  async createTransaction(userId: string, d: TransactionDto, key: string) {
    this.validateKey(key);
    return this.db.transaction(async em => {
      await this.lockUser(em, userId);
      return this.createInManager(em, userId, d, key);
    });
  }
  validateKey(key: string) { if (!key || !/^[a-zA-Z0-9_-]{8,100}$/.test(key)) throw new BadRequestException('Cần header Idempotency-Key từ 8–100 ký tự chữ, số, _ hoặc -.'); }
  async createInManager(em: EntityManager, userId: string, d: TransactionDto, key: string) {
    const fingerprint = this.fingerprint(d as unknown as Record<string, unknown>);
    const exists = await em.findOneBy(Transaction, { userId, idempotencyKey: key });
    if (exists) {
      if (exists.fingerprint !== fingerprint) throw new ConflictException('Idempotency-Key đã được dùng cho nội dung khác.');
      return exists;
    }
    await this.validateTransaction(em, userId, d);
    const t = em.create(Transaction, { ...d, userId, amount: vnd(d.amount), idempotencyKey: key, fingerprint, destinationId: d.type === 'TRANSFER' ? d.destinationId : null, categoryId: d.type === 'TRANSFER' ? null : d.categoryId });
    await this.applyDeltas(em, userId, [t], []);
    const saved = await em.save(t);
    await audit(em, userId, d.type === 'TRANSFER' ? 'TRANSFER' : 'CREATE_TRANSACTION', 'Transaction', saved.id, null, saved);
    return saved;
  }
  private async validateTransaction(em: EntityManager, userId: string, d: TransactionDto) {
    vnd(d.amount);
    if (d.date > today()) throw new BadRequestException('Ngày giao dịch không được ở tương lai; hãy dùng giao dịch định kỳ.');
    if (d.type === 'TRANSFER' && (!d.destinationId || d.destinationId === d.accountId)) throw new BadRequestException('Chuyển tiền cần hai tài khoản khác nhau.');
    if (d.type !== 'TRANSFER' && d.destinationId) throw new BadRequestException('Chỉ giao dịch chuyển tiền mới có tài khoản đích.');
    await this.validateCategory(em, userId, d.categoryId, d.type === 'TRANSFER' ? undefined : d.type);
    if (d.receiptId && !await em.getRepository(Attachment).existsBy({ id: d.receiptId, userId })) throw new BadRequestException('Hóa đơn không thuộc tài khoản.');
  }
  private async applyDeltas(em: EntityManager, userId: string, additions: Transaction[], removals: Transaction[]) {
    const deltas = new Map<string, ReturnType<typeof dec>>();
    const add = (id: string, amount: ReturnType<typeof dec>) => deltas.set(id, (deltas.get(id) || dec(0)).plus(amount));
    const apply = (t: Transaction, sign: number) => {
      add(t.accountId, dec(t.amount).mul((t.type === 'EXPENSE' || t.type === 'TRANSFER' ? -1 : 1) * sign));
      if (t.type === 'TRANSFER' && t.destinationId) add(t.destinationId, dec(t.amount).mul(sign));
    };
    removals.forEach(t => apply(t, -1)); additions.forEach(t => apply(t, 1));
    for (const id of [...deltas.keys()].sort()) {
      const a = await em.findOne(Account, { where: { id, userId }, lock: { mode: 'pessimistic_write' } });
      if (!a) throw new NotFoundException('Không tìm thấy tài khoản tiền.');
      if (a.status === 'CLOSED') throw new BadRequestException('Không thể giao dịch trên tài khoản đã đóng.');
      if (a.currency !== 'VND') throw new BadRequestException('Hiện chỉ hỗ trợ VND.');
      const next = dec(a.balance).plus(deltas.get(id)!);
      if (!a.overdraft && next.lt(0)) throw new BadRequestException(`Số dư tài khoản ${a.name} không đủ.`);
      if (next.abs().gt('9999999999999999')) throw new BadRequestException('Số dư vượt giới hạn.');
      a.balance = next.toFixed(2); await em.save(a);
    }
  }
  async transaction(userId: string, id: string, em = this.db.manager) {
    const t = await em.findOneBy(Transaction, { id, userId, deleted: false });
    if (!t) throw new NotFoundException('Không tìm thấy giao dịch.'); return t;
  }
  async patchTransaction(userId: string, id: string, patch: TransactionPatchDto) {
    return this.db.transaction(async em => {
      await this.lockUser(em, userId);
      const old = await this.transaction(userId, id, em);
      await this.assertEditable(em, old);
      const d = { ...old, ...patch } as unknown as TransactionDto;
      if (d.type !== 'TRANSFER') d.destinationId = undefined;
      if (d.type === 'TRANSFER') d.categoryId = undefined;
      await this.validateTransaction(em, userId, d);
      const next = em.create(Transaction, { ...old, ...patch, analyzedAt: null, amount: vnd(d.amount), destinationId: d.destinationId || null, categoryId: d.categoryId || null });
      await this.applyDeltas(em, userId, [next], [old]);
      await em.save(next); await audit(em, userId, 'UPDATE_TRANSACTION', 'Transaction', id, old, next); return next;
    });
  }
  private async assertEditable(em: EntityManager, t: Transaction) {
    if (t.type === 'REFUND' || await em.getRepository(Transaction).existsBy({ originalId: t.id, deleted: false }) || await em.getRepository(RecurringExecution).existsBy({ transactionId: t.id })) throw new ConflictException('Không thể sửa/xóa giao dịch refund, giao dịch đã hoàn tiền hoặc giao dịch định kỳ đã thực thi.');
  }
  async deleteTransaction(userId: string, id: string) {
    return this.db.transaction(async em => {
      await this.lockUser(em, userId);
      const t = await this.transaction(userId, id, em);
      await this.assertEditable(em, t);
      await this.applyDeltas(em, userId, [], [t]);
      t.deleted = true; await em.save(t); await audit(em, userId, 'DELETE_TRANSACTION', 'Transaction', id, t); return { message: 'Đã xóa giao dịch và khôi phục số dư.' };
    });
  }
  async refund(userId: string, id: string, d: RefundDto, key: string) {
    this.validateKey(key); const amount = vnd(d.amount);
    if (d.date > today()) throw new BadRequestException('Ngày hoàn tiền không được ở tương lai.');
    return this.db.transaction(async em => {
      await this.lockUser(em, userId);
      const fingerprint = this.fingerprint({ ...d, originalId: id });
      const existing = await em.findOneBy(Transaction, { userId, idempotencyKey: key });
      if (existing) { if (existing.fingerprint !== fingerprint) throw new ConflictException('Idempotency-Key đã dùng.'); return existing; }
      const original = await this.transaction(userId, id, em);
      if (original.type !== 'EXPENSE') throw new BadRequestException('Chỉ hoàn tiền cho chi tiêu.');
      if (d.date < original.date) throw new BadRequestException('Ngày hoàn tiền không được trước chi tiêu gốc.');
      const refunds = await em.findBy(Transaction, { originalId: id, deleted: false });
      if (refunds.reduce((s, t) => s.plus(t.amount), dec(0)).plus(amount).gt(original.amount)) throw new BadRequestException('Tổng hoàn tiền vượt chi tiêu gốc.');
      const t = em.create(Transaction, { userId, accountId: original.accountId, categoryId: original.categoryId, type: 'REFUND', amount, date: d.date, description: d.description, originalId: id, idempotencyKey: key, fingerprint });
      await this.applyDeltas(em, userId, [t], []); await em.save(t); await audit(em, userId, 'REFUND', 'Transaction', t.id, null, t); return t;
    });
  }
  queryTransactions(userId: string, q: TransactionQuery) {
    const b = this.db.getRepository(Transaction).createQueryBuilder('t').leftJoinAndSelect('t.account', 'account').leftJoinAndSelect('t.category', 'category').where('t.userId = :userId AND t.deleted = false', { userId });
    if (q.from) b.andWhere('t.date >= :from', { from: q.from });
    if (q.to) b.andWhere('t.date <= :to', { to: q.to });
    if (q.type) b.andWhere('t.type = :type', { type: q.type });
    if (q.accountId) b.andWhere('(t.accountId = :accountId OR t.destinationId = :accountId)', { accountId: q.accountId });
    if (q.categoryId) b.andWhere('t.categoryId = :categoryId', { categoryId: q.categoryId });
    if (q.minAmount) b.andWhere('t.amount >= :minAmount', { minAmount: q.minAmount });
    if (q.maxAmount) b.andWhere('t.amount <= :maxAmount', { maxAmount: q.maxAmount });
    if (q.search) b.andWhere('(t.description LIKE :search OR t.merchant LIKE :search)', { search: `%${q.search}%` });
    const sort = ['date', 'amount', 'createdAt', 'description'].includes(q.sort || '') ? q.sort! : 'date';
    return b.orderBy(`t.${sort}`, q.order || 'DESC').addOrderBy('t.id', 'ASC');
  }
  async transactions(userId: string, q: TransactionQuery) {
    const [items, total] = await this.queryTransactions(userId, q).skip((q.page - 1) * q.limit).take(q.limit).getManyAndCount(); return pageResult(items, total, q);
  }
}
