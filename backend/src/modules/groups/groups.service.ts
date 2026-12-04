import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager, In } from 'typeorm';
import { randomBytes } from 'crypto';
import { Debt, ExpenseGroup, ExpenseSplit, GroupExpense, GroupMember, Invitation, Settlement, User } from '../../database/entities';
import { audit } from '../../common/audit';
import { dec, splitExpense, today, vnd } from '../../common/money';
import { digest } from '../auth/auth.service';
import { FinanceService } from '../finance/finance.service';
import { notify } from '../planning/planning.service';
import { GroupDto, GroupExpenseDto, GroupPatchDto, SettlementDto, SettlementPatchDto } from './groups.dto';

@Injectable()
export class GroupsService {
  constructor(private db: DataSource, private finance: FinanceService) {}
  async access(em: EntityManager, userId: string, id: string, roles?: string[], lock = false) {
    const group = await em.findOne(ExpenseGroup, { where: { id }, ...(lock ? { lock: { mode: 'pessimistic_write' as const } } : {}) });
    const member = await em.findOneBy(GroupMember, { groupId: id, userId, active: true });
    if (!group || !member) throw new NotFoundException('Không tìm thấy nhóm có quyền truy cập.');
    if (roles && !roles.includes(member.role)) throw new ForbiddenException('Không đủ quyền quản lý nhóm.');
    return { group, member };
  }
  async list(userId: string) {
    const members = await this.db.manager.find(GroupMember, { where: { userId, active: true }, relations: { group: true } });
    return Promise.all(members.map(async m => ({ ...m.group, role: m.role, memberCount: await this.db.manager.countBy(GroupMember, { groupId: m.groupId, active: true }) })));
  }
  async create(userId: string, d: GroupDto) {
    return this.db.transaction(async em => {
      const g = await em.save(ExpenseGroup, em.create(ExpenseGroup, { ...d, spendingLimit: d.spendingLimit ? vnd(d.spendingLimit) : null }));
      await em.save(GroupMember, em.create(GroupMember, { groupId: g.id, userId, role: 'OWNER' }));
      await audit(em, userId, 'CREATE_GROUP', 'ExpenseGroup', g.id, null, g); return g;
    });
  }
  async detail(userId: string, id: string) {
    const { group, member } = await this.access(this.db.manager, userId, id);
    const members = await this.db.getRepository(GroupMember).createQueryBuilder('m').leftJoin('m.user', 'u').addSelect(['u.id', 'u.name', 'u.email']).where('m.groupId = :id AND m.active = true', { id }).getMany();
    const expenses = await this.db.manager.find(GroupExpense, { where: { groupId: id }, relations: { payer: true }, order: { date: 'DESC' }, take: 100 });
    const splits = expenses.length ? await this.db.manager.findBy(ExpenseSplit, { expenseId: In(expenses.map(e => e.id)) }) : [];
    const debts = await this.db.manager.findBy(Debt, { groupId: id });
    const settlements = debts.length ? await this.db.manager.find(Settlement, { where: { debtId: In(debts.map(d => d.id)) }, order: { createdAt: 'DESC' }, take: 100 }) : [];
    const invitations = member.role !== 'MEMBER' ? await this.db.manager.find(Invitation, { where: { groupId: id }, order: { createdAt: 'DESC' }, take: 50 }) : [];
    return { ...group, role: member.role, members, expenses: expenses.map(e => ({ ...e, payer: { id: e.payer.id, name: e.payer.name }, splits: splits.filter(s => s.expenseId === e.id) })), debts, settlements, invitations };
  }
  async patch(userId: string, id: string, d: GroupPatchDto) {
    return this.db.transaction(async em => {
      const { group } = await this.access(em, userId, id, ['OWNER'], true);
      if (d.closed && await em.getRepository(Debt).createQueryBuilder('d').where('d.groupId = :id AND d.remaining > 0', { id }).getCount()) throw new ConflictException('Cần thanh toán hết công nợ trước khi đóng nhóm.');
      if (d.closed && await em.getRepository(GroupExpense).existsBy({groupId:id,status:'PENDING'})) throw new ConflictException('Cần xử lý hóa đơn chờ duyệt trước khi đóng nhóm.');
      const before = { ...group }; Object.assign(group, d); if (d.spendingLimit) group.spendingLimit = vnd(d.spendingLimit);
      await em.save(group); await audit(em, userId, 'UPDATE_GROUP', 'ExpenseGroup', id, before, group); return group;
    });
  }
  async invite(userId: string, groupId: string, email: string) {
    return this.db.transaction(async em => {
      const { group } = await this.access(em, userId, groupId, ['OWNER', 'ADMIN'], true);
      if (group.closed) throw new BadRequestException('Nhóm đã đóng.');
      const address = email.toLowerCase().trim();
      const target = await em.findOneBy(User, { email: address });
      if (target && await em.getRepository(GroupMember).existsBy({ groupId, userId: target.id, active: true })) throw new ConflictException('Đã là thành viên nhóm.');
      await em.update(Invitation, { groupId, email: address, status: 'PENDING' }, { status: 'REVOKED' });
      const token = randomBytes(32).toString('hex');
      const invitation = await em.save(Invitation, em.create(Invitation, { groupId, email: address, invitedBy: userId, tokenHash: digest(token), expiresAt: new Date(Date.now() + 3 * 86400000) }));
      const link = `${process.env.FRONTEND_URL}/invitations#token=${token}`;
      if (target) await notify(em, target.id, `Lời mời: ${group.name}`, link, 'GROUP_INVITATION', `invite-${invitation.id}`);
      await audit(em, userId, 'INVITE_MEMBER', 'Invitation', invitation.id, null, { email: address, groupId });
      // One-time link returned only to authorized inviter for sharing when SMTP is unavailable.
      return { id: invitation.id, email: address, expiresAt: invitation.expiresAt, invitationLink: link };
    });
  }
  async accept(userId: string, email: string, token: string, accept: boolean) {
    const invitation = await this.db.getRepository(Invitation).createQueryBuilder('i').where('i.tokenHash = :hash', { hash: digest(token) }).getOne();
    if (!invitation) throw new NotFoundException('Lời mời không hợp lệ.');
    return this.db.transaction(async em => {
      const group = await em.findOne(ExpenseGroup, { where: { id: invitation.groupId }, lock: { mode: 'pessimistic_write' } });
      const i = await em.findOneByOrFail(Invitation, { id: invitation.id });
      if (!group || group.closed || i.email !== email || i.status !== 'PENDING' || i.expiresAt < new Date()) throw new BadRequestException('Lời mời không hợp lệ, hết hạn hoặc không đúng email.');
      i.status = accept ? 'ACCEPTED' : 'REJECTED'; await em.save(i);
      if (accept) {
        const m = await em.findOneBy(GroupMember, { groupId: i.groupId, userId });
        if (m) { m.active = true; m.role = 'MEMBER'; await em.save(m); }
        else await em.save(GroupMember, em.create(GroupMember, { groupId: i.groupId, userId, role: 'MEMBER' }));
      }
      await audit(em, userId, accept ? 'JOIN_GROUP' : 'REJECT_INVITATION', 'ExpenseGroup', i.groupId); return { groupId: i.groupId, status: i.status };
    });
  }
  async memberRole(userId: string, groupId: string, targetId: string, role: 'ADMIN' | 'MEMBER') {
    return this.db.transaction(async em => {
      await this.access(em, userId, groupId, ['OWNER'], true);
      const m = await em.findOneBy(GroupMember, { groupId, userId: targetId, active: true });
      if (!m || m.role === 'OWNER') throw new BadRequestException('Không thể thay đổi quyền Owner qua thao tác này.');
      const before = { ...m }; m.role = role; await em.save(m); await audit(em, userId, 'CHANGE_GROUP_ROLE', 'GroupMember', m.id, before, m); return m;
    });
  }
  async removeMember(userId: string, groupId: string, targetId: string) {
    return this.db.transaction(async em => {
      const { member } = await this.access(em, userId, groupId, undefined, true);
      const target = await em.findOneBy(GroupMember, { groupId, userId: targetId, active: true });
      if (!target || target.role === 'OWNER' || (targetId !== userId && member.role !== 'OWNER' && !(member.role === 'ADMIN' && target.role === 'MEMBER'))) throw new ForbiddenException('Không thể xóa thành viên này.');
      const debt = await em.getRepository(Debt).createQueryBuilder('d').where('d.groupId = :groupId AND d.remaining > 0 AND (d.debtorId = :targetId OR d.creditorId = :targetId)', { groupId, targetId }).getCount();
      const pending = await em.getRepository(GroupExpense).countBy({ groupId, status: 'PENDING' });
      if (debt || pending) throw new ConflictException('Cần xử lý công nợ và hóa đơn chờ duyệt trước khi rời nhóm.');
      target.active = false; await em.save(target); await audit(em, userId, 'REMOVE_MEMBER', 'GroupMember', target.id); return { message: 'Đã rời/xóa thành viên.' };
    });
  }
  async changeOwner(userId: string, groupId: string, targetId: string) {
    return this.db.transaction(async em => {
      const { member } = await this.access(em, userId, groupId, ['OWNER'], true);
      const target = await em.findOneBy(GroupMember, { groupId, userId: targetId, active: true });
      if (!target || targetId === userId) throw new BadRequestException('Chủ sở hữu mới không hợp lệ.');
      member.role = 'ADMIN'; target.role = 'OWNER'; await em.save([member, target]); await audit(em, userId, 'TRANSFER_GROUP_OWNER', 'ExpenseGroup', groupId, { owner: userId }, { owner: targetId }); return { message: 'Đã chuyển quyền sở hữu.' };
    });
  }
  async expense(userId: string, groupId: string, d: GroupExpenseDto, key: string) {
    this.finance.validateKey(key); const amount = vnd(d.amount);
    if (d.date > today()) throw new BadRequestException('Không được ghi hóa đơn tương lai.');
    const splits = splitExpense(amount, d.method, d.splits);
    const fingerprint = digest(JSON.stringify(d));
    return this.db.transaction(async em => {
      const { group, member } = await this.access(em, userId, groupId, undefined, true);
      if (group.closed) throw new BadRequestException('Nhóm đã đóng.');
      const old = await em.findOneBy(GroupExpense, { groupId, idempotencyKey: key });
      if (old) { if (old.fingerprint !== fingerprint) throw new ConflictException('Idempotency-Key đã dùng.'); return old; }
      if (member.role === 'MEMBER' && d.payerId !== userId) throw new ForbiddenException('Thành viên chỉ được ghi nhận khoản mình đã trả.');
      const members = await em.findBy(GroupMember, { groupId, active: true });
      if (![d.payerId, ...splits.map(s => s.userId)].every(id => members.some(m => m.userId === id))) throw new BadRequestException('Người trả và người chia phải là thành viên hiện tại.');
      if (group.spendingLimit && dec(amount).gt(group.spendingLimit)) throw new BadRequestException('Hóa đơn vượt giới hạn chi tiêu nhóm.');
      await this.finance.validateCategory(em, userId, d.categoryId, 'EXPENSE');
      const e = await em.save(GroupExpense, em.create(GroupExpense, { groupId, payerId: d.payerId, createdBy: userId, amount, description: d.description, date: d.date, method: d.method, categoryId: d.categoryId, status: group.approvalRequired && member.role === 'MEMBER' ? 'PENDING' : 'APPROVED', idempotencyKey: key, fingerprint }));
      await em.save(ExpenseSplit, splits.map(s => em.create(ExpenseSplit, { ...s, expenseId: e.id })));
      if (e.status === 'APPROVED') await this.makeDebts(em, e, splits);
      await audit(em, userId, 'CREATE_GROUP_EXPENSE', 'GroupExpense', e.id, null, e); return e;
    });
  }
  private async makeDebts(em: EntityManager, e: GroupExpense, splits: { userId: string; amount: string }[]) {
    for (const s of splits) {
      if (s.userId !== e.payerId && dec(s.amount).gt(0)) await em.save(Debt, em.create(Debt, { expenseId: e.id, groupId: e.groupId, debtorId: s.userId, creditorId: e.payerId, amount: s.amount, remaining: s.amount }));
      await notify(em, s.userId, 'Chi tiêu nhóm', `${e.description}: phần của bạn ${s.amount} VNĐ.`, 'GROUP_EXPENSE', `group-expense-${e.id}-${s.userId}`);
    }
  }
  async approve(userId: string, groupId: string, expenseId: string) {
    return this.db.transaction(async em => {
      const {group}=await this.access(em, userId, groupId, ['OWNER', 'ADMIN'], true);
      if(group.closed)throw new BadRequestException('Nhóm đã đóng.');
      const e = await em.findOneBy(GroupExpense, { id: expenseId, groupId }); if (!e) throw new NotFoundException();
      if (e.status === 'APPROVED') return e;
      if (e.status !== 'PENDING') throw new BadRequestException('Hóa đơn không ở trạng thái chờ duyệt.');
      e.status = 'APPROVED'; await em.save(e); await this.makeDebts(em, e, await em.findBy(ExpenseSplit, { expenseId })); await audit(em, userId, 'APPROVE_GROUP_EXPENSE', 'GroupExpense', expenseId); return e;
    });
  }
  async settle(userId: string, groupId: string, d: SettlementDto, key: string) {
    this.finance.validateKey(key); const amount = vnd(d.amount);
    return this.db.transaction(async em => {
      await this.access(em, userId, groupId, undefined, true);
      const debt = await em.findOne(Debt, { where: { id: d.debtId, groupId, debtorId: userId }, lock: { mode: 'pessimistic_write' } });
      if (!debt) throw new NotFoundException('Không tìm thấy khoản nợ của bạn.');
      const old = await em.findOneBy(Settlement, { debtId: debt.id, idempotencyKey: key });
      if (old) { if (!dec(old.amount).eq(amount)) throw new ConflictException('Idempotency-Key đã dùng.'); return old; }
      const pending = await em.findBy(Settlement, { debtId: debt.id, status: 'SUBMITTED' });
      const reserved = pending.reduce((s, p) => s.plus(p.amount), dec(0));
      if (dec(amount).plus(reserved).gt(debt.remaining)) throw new BadRequestException('Thanh toán vượt công nợ còn lại (đã trừ khoản đang chờ xác nhận).');
      const s = await em.save(Settlement, em.create(Settlement, { debtId: debt.id, amount, note: d.note || '', idempotencyKey: key }));
      await notify(em, debt.creditorId, 'Yêu cầu xác nhận thanh toán', `Một thành viên đã báo thanh toán ${amount} VNĐ.`, 'SETTLEMENT_SUBMITTED', `settlement-${s.id}`);
      await audit(em, userId, 'SUBMIT_SETTLEMENT', 'Settlement', s.id, null, s); return s;
    });
  }
  async confirm(userId: string, id: string, d: SettlementPatchDto) {
    const original = await this.db.manager.findOneBy(Settlement, { id }); if (!original) throw new NotFoundException();
    const initialDebt = await this.db.manager.findOneByOrFail(Debt, { id: original.debtId });
    return this.db.transaction(async em => {
      await this.access(em, userId, initialDebt.groupId, undefined, true);
      const debt = await em.findOne(Debt, { where: { id: initialDebt.id }, lock: { mode: 'pessimistic_write' } });
      if (!debt || debt.creditorId !== userId) throw new ForbiddenException('Chỉ người nhận tiền được xác nhận/tranh chấp thanh toán.');
      const s = await em.findOne(Settlement, { where: { id }, lock: { mode: 'pessimistic_write' } });
      if (!s) throw new NotFoundException();
      if (s.status === 'COMPLETED' && d.status === 'CONFIRMED') return s;
      if (s.status === 'DISPUTED' && d.status === 'RESOLVED') {
        s.status='RESOLVED';s.note=d.note||s.note;await em.save(s);await audit(em,userId,'RESOLVE_SETTLEMENT_DISPUTE','Settlement',id,original,s);await notify(em,debt.debtorId,'Tranh chấp đã được xử lý',s.note||'Hai bên có thể tạo yêu cầu thanh toán mới sau khi đối chiếu.','SETTLEMENT_RESULT',`settlement-resolved-${id}`);return s;
      }
      if (s.status !== 'SUBMITTED') throw new BadRequestException('Yêu cầu không ở trạng thái chờ xác nhận.');
      if(d.status==='RESOLVED')throw new BadRequestException('Chỉ giải quyết yêu cầu đang tranh chấp.');
      if (d.status === 'CONFIRMED') {
        if (dec(s.amount).gt(debt.remaining)) throw new BadRequestException('Số tiền vượt công nợ.');
        debt.remaining = dec(debt.remaining).minus(s.amount).toFixed(2); await em.save(debt); s.status = 'COMPLETED';
      } else s.status = 'DISPUTED';
      s.note = d.note || s.note; await em.save(s);
      await notify(em, debt.debtorId, 'Kết quả thanh toán', `Thanh toán ${s.amount} VNĐ: ${s.status}.`, 'SETTLEMENT_RESULT', `settlement-result-${s.id}`);
      await audit(em, userId, d.status === 'CONFIRMED' ? 'COMPLETE_SETTLEMENT' : 'DISPUTE_SETTLEMENT', 'Settlement', id, original, s); return s;
    });
  }
}
