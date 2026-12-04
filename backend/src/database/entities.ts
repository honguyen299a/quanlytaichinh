import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, Index, ManyToOne, JoinColumn } from 'typeorm';

export abstract class RecordBase {
  @PrimaryGeneratedColumn('uuid') id: string;
  @CreateDateColumn({ type: 'datetime', precision: 3, default: () => 'CURRENT_TIMESTAMP(3)' }) createdAt: Date;
  @UpdateDateColumn({ type: 'datetime', precision: 3, default: () => 'CURRENT_TIMESTAMP(3)', onUpdate: 'CURRENT_TIMESTAMP(3)' }) updatedAt: Date;
}
const money = { type: 'decimal' as const, precision: 18, scale: 2, default: '0.00' };

@Entity('users')
export class User extends RecordBase {
  @Column({ length: 190, unique: true }) email: string;
  @Column({ length: 100 }) name: string;
  @Column({ select: false }) passwordHash: string;
  @Column({ default: 'USER', length: 16 }) role: 'USER' | 'ADMIN';
  @Column({ default: false }) locked: boolean;
  @Column({ default: false }) emailVerified: boolean;
  @Column({ type: 'varchar', nullable: true, length: 36 }) avatarId: string | null;
  @Column({ type: 'json', nullable: true }) preferences: { email: boolean; quietStart?: number; quietEnd?: number; largeTransaction?: string; lowBalance?: string; shareAlertsWithAdmin?: boolean } | null;
}
@Entity('sessions')
export class Session extends RecordBase {
  @Column() @Index() userId: string;
  @ManyToOne(() => User, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'userId' }) user: User;
  @Column({ length: 64, select: false }) refreshHash: string;
  @Column({ type: 'datetime' }) expiresAt: Date;
  @Column({ default: false }) revoked: boolean;
  @Column({ length: 200, default: '' }) userAgent: string;
  @Column({ length: 64, default: '' }) ip: string;
}
@Entity('security_tokens')
export class SecurityToken extends RecordBase {
  @Column() userId: string;
  @ManyToOne(() => User, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'userId' }) user: User;
  @Column({ length: 64, unique: true, select: false }) tokenHash: string;
  @Column({ length: 16 }) purpose: string;
  @Column({ type: 'datetime' }) expiresAt: Date;
  @Column({ default: false }) used: boolean;
}
@Entity('accounts')
export class Account extends RecordBase {
  @Column() @Index() userId: string;
  @ManyToOne(() => User) @JoinColumn({ name: 'userId' }) user: User;
  @Column({ length: 100 }) name: string;
  @Column({ length: 20, default: 'CASH' }) type: string;
  @Column({ length: 3, default: 'VND' }) currency: string;
  @Column(money) initialBalance: string;
  @Column(money) balance: string;
  @Column({ default: false }) overdraft: boolean;
  @Column({ length: 16, default: 'ACTIVE' }) status: string;
  @Column({ length: 7, default: '#16A34A' }) color: string;
  @Column({ length: 500, default: '' }) description: string;
}
@Entity('categories')
export class Category extends RecordBase {
  @Column({ nullable: true, type: 'varchar', length: 36 }) @Index() userId: string | null;
  @ManyToOne(() => User) @JoinColumn({ name: 'userId' }) user: User;
  @Column({ length: 100 }) name: string;
  @Column({ length: 10 }) type: 'INCOME' | 'EXPENSE';
  @Column({ type: 'varchar', length: 36, nullable: true }) parentId: string | null;
  @ManyToOne(() => Category) @JoinColumn({ name: 'parentId' }) parent: Category;
  @Column({ default: true }) active: boolean;
  @Column({ length: 7, default: '#16A34A' }) color: string;
  @Column({ length: 40, default: 'category' }) icon: string;
}
@Entity('transactions')
@Index(['userId', 'date'])
@Index(['userId', 'idempotencyKey'], { unique: true })
export class Transaction extends RecordBase {
  @Column() userId: string;
  @ManyToOne(() => User) @JoinColumn({ name: 'userId' }) user: User;
  @Column() accountId: string;
  @ManyToOne(() => Account) @JoinColumn({ name: 'accountId' }) account: Account;
  @Column({ type: 'varchar', length: 36, nullable: true }) destinationId: string | null;
  @ManyToOne(() => Account) @JoinColumn({ name: 'destinationId' }) destination: Account;
  @Column({ type: 'varchar', length: 36, nullable: true }) categoryId: string | null;
  @ManyToOne(() => Category) @JoinColumn({ name: 'categoryId' }) category: Category;
  @Column({ length: 10 }) type: 'INCOME' | 'EXPENSE' | 'TRANSFER' | 'REFUND';
  @Column(money) amount: string;
  @Column({ length: 3, default: 'VND' }) currency: string;
  @Column({ type: 'date' }) date: string;
  @Column({ length: 500 }) description: string;
  @Column({ length: 150, default: '' }) merchant: string;
  @Column({ length: 100, default: '' }) location: string;
  @Column({ length: 30, default: 'OTHER' }) paymentMethod: string;
  @Column({ type: 'json', nullable: true }) tags: string[] | null;
  @Column({ type: 'varchar', length: 36, nullable: true }) originalId: string | null;
  @ManyToOne(() => Transaction) @JoinColumn({ name: 'originalId' }) original: Transaction;
  @Column({ type: 'varchar', length: 36, nullable: true }) receiptId: string | null;
  @Column({ type: 'varchar', length: 100, nullable: true }) idempotencyKey: string | null;
  @Column({ type: 'varchar', length: 64, nullable: true }) fingerprint: string | null;
  @Column({ default: false }) deleted: boolean;
  @Column({ type: 'datetime', nullable: true }) analyzedAt: Date | null;
}
@Entity('expense_groups')
export class ExpenseGroup extends RecordBase {
  @Column({ length: 100 }) name: string;
  @Column({ length: 500, default: '' }) description: string;
  @Column({ default: false }) closed: boolean;
  @Column({ default: false }) approvalRequired: boolean;
  @Column({ ...money, nullable: true, default: null }) spendingLimit: string | null;
}
@Entity('group_members')
@Index(['groupId', 'userId'], { unique: true })
export class GroupMember extends RecordBase {
  @Column() groupId: string;
  @ManyToOne(() => ExpenseGroup) @JoinColumn({ name: 'groupId' }) group: ExpenseGroup;
  @Column() userId: string;
  @ManyToOne(() => User) @JoinColumn({ name: 'userId' }) user: User;
  @Column({ length: 10, default: 'MEMBER' }) role: 'OWNER' | 'ADMIN' | 'MEMBER';
  @Column({ default: true }) active: boolean;
}
@Entity('invitations')
export class Invitation extends RecordBase {
  @Column() groupId: string;
  @ManyToOne(() => ExpenseGroup) @JoinColumn({ name: 'groupId' }) group: ExpenseGroup;
  @Column({ length: 190 }) email: string;
  @Column() invitedBy: string;
  @ManyToOne(() => User) @JoinColumn({ name: 'invitedBy' }) inviter: User;
  @Column({ length: 64, unique: true, select: false }) tokenHash: string;
  @Column({ type: 'datetime' }) expiresAt: Date;
  @Column({ length: 16, default: 'PENDING' }) status: string;
}
@Entity('group_expenses')
@Index(['groupId', 'idempotencyKey'], { unique: true })
export class GroupExpense extends RecordBase {
  @Column({ length: 100 }) idempotencyKey: string;
  @Column({ length: 64 }) fingerprint: string;
  @Column() groupId: string;
  @ManyToOne(() => ExpenseGroup) @JoinColumn({ name: 'groupId' }) group: ExpenseGroup;
  @Column() payerId: string;
  @ManyToOne(() => User) @JoinColumn({ name: 'payerId' }) payer: User;
  @Column() createdBy: string;
  @ManyToOne(() => User) @JoinColumn({ name: 'createdBy' }) creator: User;
  @Column(money) amount: string;
  @Column({ length: 500 }) description: string;
  @Column({ type: 'date' }) date: string;
  @Column({ length: 16 }) method: string;
  @Column({ type: 'varchar', length: 36, nullable: true }) categoryId: string | null;
  @ManyToOne(() => Category) @JoinColumn({ name: 'categoryId' }) category: Category;
  @Column({ length: 16, default: 'APPROVED' }) status: string;
}
@Entity('expense_splits')
@Index(['expenseId', 'userId'], { unique: true })
export class ExpenseSplit extends RecordBase {
  @Column() expenseId: string;
  @ManyToOne(() => GroupExpense) @JoinColumn({ name: 'expenseId' }) expense: GroupExpense;
  @Column() userId: string;
  @ManyToOne(() => User) @JoinColumn({ name: 'userId' }) user: User;
  @Column(money) amount: string;
}
@Entity('debts')
@Index(['expenseId', 'debtorId'], { unique: true })
export class Debt extends RecordBase {
  @Column() expenseId: string;
  @ManyToOne(() => GroupExpense) @JoinColumn({ name: 'expenseId' }) expense: GroupExpense;
  @Column() groupId: string;
  @ManyToOne(() => ExpenseGroup) @JoinColumn({ name: 'groupId' }) group: ExpenseGroup;
  @Column() debtorId: string;
  @ManyToOne(() => User) @JoinColumn({ name: 'debtorId' }) debtor: User;
  @Column() creditorId: string;
  @ManyToOne(() => User) @JoinColumn({ name: 'creditorId' }) creditor: User;
  @Column(money) amount: string;
  @Column(money) remaining: string;
}
@Entity('settlements')
@Index(['debtId', 'idempotencyKey'], { unique: true })
export class Settlement extends RecordBase {
  @Column({ length: 100 }) idempotencyKey: string;
  @Column() debtId: string;
  @ManyToOne(() => Debt) @JoinColumn({ name: 'debtId' }) debt: Debt;
  @Column(money) amount: string;
  @Column({ length: 16, default: 'SUBMITTED' }) status: string;
  @Column({ length: 500, default: '' }) note: string;
}
@Entity('budgets')
@Index(['userId', 'startDate', 'endDate'])
export class Budget extends RecordBase {
  @Column() userId: string;
  @ManyToOne(() => User) @JoinColumn({ name: 'userId' }) user: User;
  @Column({ type: 'varchar', length: 36, nullable: true }) categoryId: string | null;
  @ManyToOne(() => Category) @JoinColumn({ name: 'categoryId' }) category: Category;
  @Column({ type: 'varchar', length: 36, nullable: true }) groupId: string | null;
  @ManyToOne(() => ExpenseGroup) @JoinColumn({ name: 'groupId' }) group: ExpenseGroup;
  @Column({ length: 100 }) name: string;
  @Column(money) amount: string;
  @Column({ type: 'date' }) startDate: string;
  @Column({ type: 'date' }) endDate: string;
  @Column({ type: 'json' }) thresholds: number[];
  @Column({ default: true }) active: boolean;
}
@Entity('alerts')
export class Alert extends RecordBase {
  @Column() @Index() userId: string;
  @ManyToOne(() => User) @JoinColumn({ name: 'userId' }) user: User;
  @Column({ length: 40 }) type: string;
  @Column({ length: 12 }) severity: string;
  @Column({ length: 20, default: 'NEW' }) status: string;
  @Column({ length: 500 }) description: string;
  @Column({ length: 190, unique: true }) dedupeKey: string;
  @Column({ type: 'varchar', length: 36, nullable: true }) transactionId: string | null;
  @ManyToOne(() => Transaction) @JoinColumn({ name: 'transactionId' }) transaction: Transaction;
  @Column({ type: 'varchar', length: 36, nullable: true }) budgetId: string | null;
  @ManyToOne(() => Budget) @JoinColumn({ name: 'budgetId' }) budget: Budget;
  @Column({ default: false }) adminVisible: boolean;
  @Column({ type: 'varchar', length: 36, nullable: true }) assignedTo: string | null;
  @ManyToOne(() => User) @JoinColumn({ name: 'assignedTo' }) assignee: User;
  @Column({ length: 1000, default: '' }) resolutionNote: string;
  @Column({ type: 'json', nullable: true }) history: { status: string; actor: string; at: string; note: string }[] | null;
}
@Entity('recurring_rules')
export class RecurringRule extends RecordBase {
  @Column() @Index() userId: string;
  @ManyToOne(() => User) @JoinColumn({ name: 'userId' }) user: User;
  @Column() accountId: string;
  @ManyToOne(() => Account) @JoinColumn({ name: 'accountId' }) account: Account;
  @Column({ type: 'varchar', length: 36, nullable: true }) categoryId: string | null;
  @ManyToOne(() => Category) @JoinColumn({ name: 'categoryId' }) category: Category;
  @Column({ length: 10 }) type: 'INCOME' | 'EXPENSE';
  @Column(money) amount: string;
  @Column({ length: 500 }) description: string;
  @Column({ length: 10 }) frequency: string;
  @Column({ default: 1 }) interval: number;
  @Column({ type: 'date' }) startDate: string;
  @Column({ type: 'date' }) @Index() nextDate: string;
  @Column({ type: 'date', nullable: true }) endDate: string | null;
  @Column({ default: true }) active: boolean;
}
@Entity('recurring_executions')
@Index(['ruleId', 'dueDate'], { unique: true })
export class RecurringExecution extends RecordBase {
  @Column() ruleId: string;
  @ManyToOne(() => RecurringRule) @JoinColumn({ name: 'ruleId' }) rule: RecurringRule;
  @Column({ type: 'date' }) dueDate: string;
  @Column({ unique: true }) transactionId: string;
  @ManyToOne(() => Transaction) @JoinColumn({ name: 'transactionId' }) transaction: Transaction;
}
@Entity('saving_goals')
export class SavingGoal extends RecordBase {
  @Column() @Index() userId: string;
  @ManyToOne(() => User) @JoinColumn({ name: 'userId' }) user: User;
  @Column({ length: 100 }) name: string;
  @Column(money) targetAmount: string;
  @Column(money) currentAmount: string;
  @Column({ type: 'date' }) targetDate: string;
  @Column({ length: 10, default: 'MEDIUM' }) priority: string;
  @Column({ length: 16, default: 'ACTIVE' }) status: string;
}
@Entity('goal_contributions')
@Index(['goalId', 'idempotencyKey'], { unique: true })
export class GoalContribution extends RecordBase {
  @Column({ length: 100 }) idempotencyKey: string;
  @Column() goalId: string;
  @ManyToOne(() => SavingGoal) @JoinColumn({ name: 'goalId' }) goal: SavingGoal;
  @Column() accountId: string;
  @ManyToOne(() => Account) @JoinColumn({ name: 'accountId' }) account: Account;
  @Column(money) amount: string;
  @Column({ length: 12 }) type: 'DEPOSIT' | 'WITHDRAW';
}
@Entity('notifications')
@Index(['userId', 'read', 'createdAt'])
export class Notification extends RecordBase {
  @Column({ default: false }) deleted: boolean;
  @Column() userId: string;
  @ManyToOne(() => User) @JoinColumn({ name: 'userId' }) user: User;
  @Column({ length: 150 }) title: string;
  @Column({ type: 'text' }) message: string;
  @Column({ length: 40 }) type: string;
  @Column({ length: 190, unique: true }) dedupeKey: string;
  @Column({ default: false }) read: boolean;
  @Column({ default: false }) emailRequired: boolean;
  @Column({ type: 'datetime', nullable: true }) emailSentAt: Date | null;
  @Column({ default: 0 }) emailAttempts: number;
  @Column({ type: 'datetime', nullable: true }) emailNextAttemptAt: Date | null;
}
@Entity('attachments')
export class Attachment extends RecordBase {
  @Column() userId: string;
  @ManyToOne(() => User) @JoinColumn({ name: 'userId' }) user: User;
  @Column({ length: 100 }) filename: string;
  @Column({ length: 100 }) originalName: string;
  @Column({ length: 30 }) mime: string;
  @Column({ type: 'int' }) size: number;
}
@Entity('audit_logs')
export class AuditLog extends RecordBase {
  @Column({ type: 'varchar', length: 36, nullable: true }) @Index() actorId: string | null;
  @ManyToOne(() => User) @JoinColumn({ name: 'actorId' }) actor: User;
  @Column({ length: 60 }) action: string;
  @Column({ length: 50 }) entityType: string;
  @Column({ type: 'varchar', length: 36, nullable: true }) entityId: string | null;
  @Column({ type: 'json', nullable: true }) beforeData: Record<string, unknown> | null;
  @Column({ type: 'json', nullable: true }) afterData: Record<string, unknown> | null;
  @Column({ length: 64, default: '' }) ip: string;
  @Column({ length: 200, default: '' }) userAgent: string;
}
@Entity('system_settings')
export class SystemSetting extends RecordBase {
  @Column({ length: 100, unique: true }) key: string;
  @Column({ type: 'json' }) value: unknown;
}
export const entities = [User, Session, SecurityToken, Account, Category, Transaction, ExpenseGroup, GroupMember, Invitation, GroupExpense, ExpenseSplit, Debt, Settlement, Budget, Alert, RecurringRule, RecurringExecution, SavingGoal, GoalContribution, Notification, Attachment, AuditLog, SystemSetting];
