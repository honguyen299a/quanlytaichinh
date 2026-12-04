import 'reflect-metadata';
import 'dotenv/config';
import { hash } from 'bcryptjs';
import { randomUUID } from 'crypto';
import ds from './data-source';
import { Account, Budget, Category, Debt, ExpenseGroup, ExpenseSplit, GroupExpense, GroupMember, RecurringRule, SavingGoal, GoalContribution, Settlement, SystemSetting, User } from './entities';
import { FinanceService } from '../modules/finance/finance.service';
import { dec, today } from '../common/money';
import { PlanningService, notify } from '../modules/planning/planning.service';
import { AnomalyService } from '../modules/jobs/anomaly.service';

async function seed() {
 if (process.env.NODE_ENV === 'production') throw new Error('Seed demo bị vô hiệu hóa trong production.');
 const password = process.env.SEED_PASSWORD;
 if (!password || password.length < 12 || Buffer.byteLength(password) > 72) throw new Error('Đặt SEED_PASSWORD trong .env, từ 12 ký tự và không quá 72 byte.');
 await ds.initialize();
 try {
  if (await ds.getRepository(SystemSetting).existsBy({ key: 'demoSeedVersion' })) { console.log('Seed đã tồn tại; không ghi đè dữ liệu hiện tại.'); return; }
  const passwordHash = await hash(password, 12); const finance = new FinanceService(ds); const now = today(); const names = ['Thu Hiền', 'Minh Anh', 'Hoàng Nam', 'Linh Nguyễn', 'Quang Huy'];
  await ds.transaction(async em => {
   const users: User[] = [];
   for (let i = 0; i < 6; i++) {
    const email = i === 5 ? 'admin@smart-expense.local' : `user${i + 1}@smart-expense.local`;
    if (await em.getRepository(User).existsBy({ email })) throw new Error('Email demo đã tồn tại ngoài seed. Seed dừng để không sửa tài khoản hiện có.');
    users.push(await em.save(User, em.create(User, { email, name: i === 5 ? 'Quản trị Smart Expense' : names[i], passwordHash, role: i === 5 ? 'ADMIN' : 'USER', emailVerified: true, preferences: { email: false, shareAlertsWithAdmin: i === 0, largeTransaction: '5000000', lowBalance: '100000' } })));
   }
   const categories: Category[] = [];
   const expenseNames = ['Ăn uống', 'Đi lại', 'Mua sắm', 'Nhà ở', 'Hóa đơn', 'Sức khỏe', 'Giáo dục', 'Giải trí', 'Du lịch', 'Chăm sóc cá nhân', 'Bảo hiểm', 'Khác'];
   const incomeNames = ['Lương', 'Thưởng', 'Freelance', 'Đầu tư', 'Quà tặng', 'Khác'];
   for (const [type, list] of [['EXPENSE', expenseNames], ['INCOME', incomeNames]] as const) for (const name of list) categories.push(await em.save(Category, em.create(Category, { userId: null, name, type })));
   for (const [index, user] of users.entries()) {
    const bank = await em.save(Account, em.create(Account, { userId: user.id, name: 'Tài khoản ngân hàng', type: 'BANK', initialBalance: '15000000.00', balance: '15000000.00', color: '#16a34a' }));
    const cash = await em.save(Account, em.create(Account, { userId: user.id, name: 'Ví tiền mặt', type: 'CASH', initialBalance: '3000000.00', balance: '3000000.00', color: '#f59e0b' }));
    await em.save(Account, em.create(Account, { userId: user.id, name: 'Ví điện tử', type: 'EWALLET', initialBalance: '1000000.00', balance: '1000000.00', color: '#8b5cf6' }));
    for (let m = 5; m >= 0; m--) {
     const month = new Date(now.slice(0, 7) + '-01T00:00:00Z'); month.setUTCMonth(month.getUTCMonth() - m); const first = month.toISOString().slice(0, 10); const end = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0)).toISOString().slice(0, 10); const lastDay = m === 0 ? Number(now.slice(-2)) : Number(end.slice(-2));
     await finance.createInManager(em, user.id, { accountId: bank.id, categoryId: categories.find(c => c.name === 'Lương')!.id, type: 'INCOME', amount: String(18000000 + index * 1000000), date: first, description: 'Lương tháng ' + first.slice(5, 7) }, `seed-income-${index}-${m}`);
     const values = [1500000, 800000, 2000000, 6000000, 600000, 300000, 450000, 550000, 500000, 200000, 150000, 100000];
     for (let c = 0; c < expenseNames.length; c++) { const day = Math.min(2 + c * 2, lastDay); const date = first.slice(0, 8) + String(day).padStart(2, '0'); await finance.createInManager(em, user.id, { accountId: bank.id, categoryId: categories[c].id, type: 'EXPENSE', amount: String(values[c] + m * 10000), date, description: ['Bữa ăn cùng gia đình', 'Di chuyển trong tháng', 'Mua sắm đồ dùng', 'Tiền thuê nhà', 'Điện, nước & internet', 'Khám sức khỏe', 'Khóa học kỹ năng', 'Cuối tuần cùng bạn bè', 'Quỹ chuyến đi', 'Chăm sóc bản thân', 'Bảo hiểm định kỳ', 'Chi phí khác'][c], merchant: c === 0 ? 'Bếp Nhà' : '' }, `seed-expense-${index}-${m}-${c}`); }
     if (m > 0) await em.save(Budget, em.create(Budget, { userId: user.id, name: 'Ngân sách tháng ' + first.slice(5, 7), amount: '15000000.00', startDate: first, endDate: end, thresholds: [50,80,100,120] }));
    }
    const start = now.slice(0, 7) + '-01'; const end = new Date(Date.UTC(Number(now.slice(0,4)), Number(now.slice(5,7)), 0)).toISOString().slice(0,10);
    for (const [i, limit] of ['3000000', '1000000', '2000000', '5000000'].entries()) await em.save(Budget, em.create(Budget, { userId: user.id, categoryId: categories[i].id, name: ['Ăn uống tháng này', 'Di chuyển tháng này', 'Mua sắm tháng này', 'Nhà ở tháng này'][i], amount: limit, startDate: start, endDate: end, thresholds: [50,80,100,120] }));
    const goal = await em.save(SavingGoal, em.create(SavingGoal, { userId: user.id, name: 'Quỹ dự phòng', targetAmount: '30000000.00', currentAmount: '9000000.00', targetDate: `${Number(now.slice(0,4))+1}-06-30` }));
    const currentBank = await em.findOneByOrFail(Account, { id: bank.id }); currentBank.balance = dec(currentBank.balance).minus('9000000').toFixed(2); await em.save(currentBank);
    await em.save(GoalContribution, em.create(GoalContribution, { goalId: goal.id, accountId: bank.id, amount: '9000000.00', type: 'DEPOSIT', idempotencyKey: `seed-goal-${index}` }));
    const nextMonth = new Date(start + 'T00:00:00Z'); nextMonth.setUTCMonth(nextMonth.getUTCMonth() + 1);
    await em.save(RecurringRule, em.create(RecurringRule, { userId: user.id, accountId: bank.id, categoryId: categories[3].id, type: 'EXPENSE', amount: '6000000.00', description: 'Tiền thuê nhà định kỳ', frequency: 'MONTHLY', startDate: nextMonth.toISOString().slice(0,10), nextDate: nextMonth.toISOString().slice(0,10) }));
    if (index === 0) {
     await finance.createInManager(em, user.id, { accountId: bank.id, type: 'TRANSFER', destinationId: cash.id, amount: '500000', date: now, description: 'Rút thêm tiền mặt' }, 'seed-transfer-0001');
     for (let i = 0; i < 2; i++) await finance.createInManager(em, user.id, { accountId: bank.id, categoryId: categories[2].id, type: 'EXPENSE', amount: '5500000', date: now, description: 'Thiết bị làm việc', merchant: 'Tech Store' }, `seed-anomaly-${i}`);
    }
    await notify(em, user.id, 'Chào mừng đến Smart Expense', 'Dữ liệu demo đã sẵn sàng. Bắt đầu bằng cách khám phá tổng quan tài chính và đặt mục tiêu của bạn.', 'SYSTEM', `seed-welcome-${index}`);
   }
   for (let i = 0; i < 3; i++) {
    const g = await em.save(ExpenseGroup, em.create(ExpenseGroup, { name: ['Gia đình nhỏ', 'Đà Lạt cuối tuần', 'Nhà chung vui vẻ'][i], description: ['Cùng xây dựng kế hoạch chi tiêu gia đình.', 'Chia sẻ chi phí cho những trải nghiệm đáng nhớ.', 'Tiền nhà, hóa đơn và sinh hoạt chung.'][i], approvalRequired: i === 2 }));
    const members = users.slice(0, i === 1 ? 5 : 3);
    for (const [j, u] of members.entries()) await em.save(GroupMember, em.create(GroupMember, { groupId: g.id, userId: u.id, role: j === 0 ? 'OWNER' : j === 1 ? 'ADMIN' : 'MEMBER' }));
    const e = await em.save(GroupExpense, em.create(GroupExpense, { groupId: g.id, payerId: users[0].id, createdBy: users[0].id, amount: String(members.length * 300000), description: ['Bữa tối gia đình', 'Đặt phòng homestay', 'Hóa đơn internet'][i], date: now, method: 'EQUAL', idempotencyKey: `seed-group-${i}`, fingerprint: 'seed' }));
    for (const [j,u] of members.entries()) {
     await em.save(ExpenseSplit, em.create(ExpenseSplit, { expenseId: e.id, userId: u.id, amount: '300000.00' }));
     if (j) { const debt = await em.save(Debt, em.create(Debt, { expenseId: e.id, groupId: g.id, debtorId: u.id, creditorId: users[0].id, amount: '300000.00', remaining: j === 1 && i === 0 ? '200000.00' : '300000.00' })); if (j === 1 && i === 0) await em.save(Settlement, em.create(Settlement, { debtId: debt.id, amount: '100000.00', status: 'COMPLETED', note: 'Đã nhận chuyển khoản', idempotencyKey: 'seed-settlement-0001' })); }
    }
   }
   await em.save(SystemSetting, em.create(SystemSetting, { key: 'budgetThresholds', value: [50,80,100,120] }));
   await em.save(SystemSetting, em.create(SystemSetting, { key: 'anomaly', value: { largeTransaction: '5000000', lowBalance: '100000', spikeMultiplier: 3, categoryMultiplier: 1.5 } }));
   await em.save(SystemSetting, em.create(SystemSetting, { key: 'demoSeedVersion', value: 1 }));
  });
  const planning = new PlanningService(ds, finance); await planning.monitorBudgets(); const anomaly = new AnomalyService(ds, planning);
  const anomalies = await ds.getRepository('transactions').createQueryBuilder('t').where('t.idempotencyKey LIKE :key', { key: 'seed-anomaly-%' }).getMany(); for (const t of anomalies) await anomaly.analyze(t.id);
  console.log('Seed thành công: 1 admin, 5 user, 3 nhóm, 6 tháng giao dịch.');
  console.log('Demo: user1@smart-expense.local … user5@smart-expense.local; admin@smart-expense.local. Mật khẩu lấy từ SEED_PASSWORD trong .env.');
 } finally { await ds.destroy(); }
}
seed().catch(e => { console.error(e.message); process.exitCode = 1; });
