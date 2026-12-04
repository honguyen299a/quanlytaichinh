import { MigrationInterface, QueryRunner } from 'typeorm';
export class FinancialConstraints1800000000001 implements MigrationInterface {
 name = 'FinancialConstraints1800000000001';
 async up(q: QueryRunner) {
  await q.query('ALTER TABLE transactions ADD CONSTRAINT FK_transaction_receipt FOREIGN KEY (receiptId) REFERENCES attachments(id)');
  await q.query('ALTER TABLE users ADD CONSTRAINT FK_user_avatar FOREIGN KEY (avatarId) REFERENCES attachments(id)');
  for (const table of ['transactions','group_expenses','debts','settlements','budgets','recurring_rules','goal_contributions']) await q.query(`ALTER TABLE ${table} ADD CONSTRAINT CK_${table}_amount CHECK (amount > 0)`);
  await q.query('ALTER TABLE debts ADD CONSTRAINT CK_debt_remaining CHECK (remaining >= 0 AND remaining <= amount)');
  await q.query('ALTER TABLE accounts ADD CONSTRAINT CK_account_balance CHECK ((overdraft = 1 OR balance >= 0) AND initialBalance >= 0)');
  await q.query('ALTER TABLE budgets ADD CONSTRAINT CK_budget_dates CHECK (endDate >= startDate)');
  await q.query('ALTER TABLE saving_goals ADD CONSTRAINT CK_goal_amounts CHECK (targetAmount > 0 AND currentAmount >= 0)');
 }
 async down(q: QueryRunner) {
  await q.query('ALTER TABLE transactions DROP FOREIGN KEY FK_transaction_receipt');
  await q.query('ALTER TABLE users DROP FOREIGN KEY FK_user_avatar');
  for (const table of ['transactions','group_expenses','debts','settlements','budgets','recurring_rules','goal_contributions']) await q.query(`ALTER TABLE ${table} DROP CHECK CK_${table}_amount`);
  for (const [table, name] of [['debts','CK_debt_remaining'],['accounts','CK_account_balance'],['budgets','CK_budget_dates'],['saving_goals','CK_goal_amounts']]) await q.query(`ALTER TABLE ${table} DROP CHECK ${name}`);
 }
}
