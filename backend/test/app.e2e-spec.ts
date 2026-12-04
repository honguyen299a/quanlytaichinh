import 'reflect-metadata';
import 'dotenv/config';
import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { createConnection, Connection } from 'mysql2/promise';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { randomBytes, randomUUID } from 'crypto';
import { ThrottlerGuard } from '@nestjs/throttler';
import { configureApp } from '../src/bootstrap';
import { dbOptions } from '../src/database/data-source';
import { assertRedis } from '../src/modules/jobs/jobs.service';
import { PlanningService } from '../src/modules/planning/planning.service';
import { AnomalyService } from '../src/modules/jobs/anomaly.service';
import { Alert, Notification, RecurringExecution, Session, Transaction, User, SecurityToken } from '../src/database/entities';
import { AuthService, digest } from '../src/modules/auth/auth.service';

describe('Local MySQL + Redis API integration', () => {
 let app: INestApplication; let db: DataSource; let root: Connection; let created = false;
 const originalDatabase = process.env.DATABASE_NAME;
 const database = `smart_expense_test_${process.pid}_${Date.now()}`;
 const password = randomBytes(18).toString('base64url');
 let tokenA: string, tokenB: string, adminToken: string, refreshA: string, refreshB: string, userA: string, userB: string, adminId: string;
 let accountA: string, accountA2: string, accountB: string, expense: string, groupId: string, debtId: string, settlementId: string, budgetId: string;
 const api = () => request(app.getHttpServer());
 const get = (path: string, token = tokenA) => api().get('/api/v1/' + path).auth(token, { type: 'bearer' });
 const post = (path: string, data: any, token = tokenA, key = randomUUID()) => api().post('/api/v1/' + path).auth(token, { type: 'bearer' }).set('Idempotency-Key', key).send(data);
 const patch = (path: string, data: any, token = tokenA) => api().patch('/api/v1/' + path).auth(token, { type: 'bearer' }).send(data);
 const remove = (path: string, token = tokenA) => api().delete('/api/v1/' + path).auth(token, { type: 'bearer' });
 beforeAll(async () => {
  await assertRedis();
  root = await createConnection({ host: process.env.DATABASE_HOST, port: Number(process.env.DATABASE_PORT || 3306), user: process.env.DATABASE_USERNAME, password: process.env.DATABASE_PASSWORD, allowPublicKeyRetrieval: ['127.0.0.1','localhost'].includes(process.env.DATABASE_HOST || '127.0.0.1') });
  if (!/^smart_expense_test_\d+_\d+$/.test(database)) throw new Error('Unsafe test database name');
  await root.query(`CREATE DATABASE \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`); created = true;
  process.env.DATABASE_NAME = database; process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET ||= randomBytes(48).toString('hex'); process.env.JWT_REFRESH_SECRET ||= randomBytes(48).toString('hex');
  const migration = new DataSource(dbOptions()); await migration.initialize(); await migration.runMigrations();
  // Verify rollback and a clean re-apply against the isolated test schema.
  for (let i=0;i<3;i++) await migration.undoLastMigration();
  await migration.runMigrations(); await migration.destroy();
  const { AppModule } = await import('../src/app.module');
  const module = await Test.createTestingModule({ imports: [AppModule] }).overrideGuard(ThrottlerGuard).useValue({ canActivate: () => true }).compile();
  app = module.createNestApplication({ logger: false }); configureApp(app, false); await app.init(); db = app.get(DataSource);
  for (const name of ['alice', 'bob', 'admin']) await post('auth/register', { name, email: `${name}@test.local`, password }).expect(201);
  const a = await post('auth/login', { email: 'alice@test.local', password }); tokenA = a.body.data.accessToken; refreshA = a.body.data.refreshToken; userA = a.body.data.user.id;
  const b = await post('auth/login', { email: 'bob@test.local', password }); tokenB = b.body.data.accessToken; refreshB=b.body.data.refreshToken; userB = b.body.data.user.id;
  const admin = await db.getRepository(User).findOneByOrFail({ email: 'admin@test.local' }); adminId = admin.id; await db.manager.update(User, { id: adminId }, { role: 'ADMIN' });
  adminToken = (await post('auth/login', { email: 'admin@test.local', password })).body.data.accessToken;
 });
 afterAll(async () => {
  if (app) { const { getQueueToken } = await import('@nestjs/bullmq'); const queue = app.get(getQueueToken('tasks')); await queue.obliterate({ force: true }); await app.close(); }
  if (root) { if (created && /^smart_expense_test_\d+_\d+$/.test(database)) await root.query(`DROP DATABASE \`${database}\``); await root.end(); }
  process.env.DATABASE_NAME = originalDatabase;
 });
 test('requires auth, validates DTO and enforces RBAC', async () => {
  await api().get('/api/v1/health').expect(200);expect((await db.query('SELECT @@session.time_zone AS tz'))[0].tz).toBe('+00:00');
  await api().get('/api/v1/accounts').expect(401); await get('admin/dashboard').expect(403);
  await post('accounts', { name: 'bad', type: 'CASH', initialBalance: '1.5' }).expect(400);
  await post('accounts', { name: 'bad', type: 'CASH', initialBalance: '100', userId: userB }).expect(400);
 });
 test('creates multiple accounts and isolates ownership', async () => {
  accountA = (await post('accounts', { name: 'Bank A', type: 'BANK', initialBalance: '10000' }).expect(201)).body.data.id;
  accountA2 = (await post('accounts', { name: 'Cash A', type: 'CASH', initialBalance: '0' }).expect(201)).body.data.id;
  accountB = (await post('accounts', { name: 'Bank B', type: 'BANK', initialBalance: '5000' }, tokenB).expect(201)).body.data.id;
  await get(`accounts/${accountA}`, tokenB).expect(404);
  await post('transactions', { accountId: accountB, type: 'EXPENSE', amount: '1', description: 'IDOR', date: today() }).expect(404);
 });
 test('expense edits, deletion and insufficient funds preserve balances', async () => {
  const t = (await post('transactions', { accountId: accountA, type: 'EXPENSE', amount: '1000', description: 'Lunch', date: today() }).expect(201)).body.data;
  await patch(`transactions/${t.id}`, { amount: '2000' }).expect(200);
  expect((await get(`accounts/${accountA}`)).body.data.balance).toBe('8000.00');
  await post('transactions', { accountId: accountA, type: 'EXPENSE', amount: '9000', description: 'Too much', date: today() }).expect(400);
  await remove(`transactions/${t.id}`).expect(200); expect((await get(`accounts/${accountA}`)).body.data.balance).toBe('10000.00');
 });
 test('transfer is atomic, idempotent and excluded from income/expense', async () => {
  const d = { accountId: accountA, destinationId: accountA2, type: 'TRANSFER', amount: '2000', description: 'Transfer', date: today() }; const key = randomUUID();
  const one = await post('transactions', d, tokenA, key).expect(201); const two = await post('transactions', d, tokenA, key).expect(201); expect(one.body.data.id).toBe(two.body.data.id);
  await post('transactions', { ...d, amount: '3000' }, tokenA, key).expect(409);
  expect((await get(`accounts/${accountA}`)).body.data.balance).toBe('8000.00'); expect((await get(`accounts/${accountA2}`)).body.data.balance).toBe('2000.00');
  const report = (await get('reports/overview')).body.data; expect(report.income).toBe('0.00'); expect(report.expense).toBe('0.00');
  await post('transactions', { ...d, amount: '9000' }).expect(400); expect((await get(`accounts/${accountA2}`)).body.data.balance).toBe('2000.00');
 });
 test('concurrent expenses cannot overdraw a non-overdraft account', async () => {
  const body = { accountId: accountA2, type: 'EXPENSE', amount: '1500', description: 'Concurrent', date: today() };
  const results = await Promise.all([post('transactions',body),post('transactions',body)]); expect(results.map(r=>r.status).sort()).toEqual([201,400]);
  expect((await get(`accounts/${accountA2}`)).body.data.balance).toBe('500.00');
 });
 test('refunds cannot exceed the original expense under concurrency', async () => {
  expense = (await post('transactions', { accountId: accountA, type: 'EXPENSE', amount: '1000', description: 'Refund original', date: today() })).body.data.id;
  const results = await Promise.all([post(`transactions/${expense}/refund`,{amount:'700',date:today(),description:'Refund'}),post(`transactions/${expense}/refund`,{amount:'700',date:today(),description:'Refund'})]);
  expect(results.map(r=>r.status).sort()).toEqual([201,400]); await patch(`transactions/${expense}`,{amount:'1'}).expect(409); await remove(`transactions/${expense}`).expect(409);
 });
 test('budget alerts at 80/100/120 are deduplicated', async () => {
  budgetId = (await post('budgets',{name:'Test budget',amount:'100',startDate:today(),endDate:today(),thresholds:[80,100,120]})).body.data.id;
  const s = app.get(PlanningService); await s.monitorBudgets(); await s.monitorBudgets();
  expect(await db.getRepository(Alert).countBy({budgetId})).toBe(3);
  const p = (await get(`budgets/${budgetId}/progress`)).body.data.progress; expect(p.status).toBe('CRITICAL'); await get(`budgets/${budgetId}`,tokenB).expect(404);
 });
 test('group invitation, split conservation and member permissions', async () => {
  groupId = (await post('groups',{name:'Trip',approvalRequired:true})).body.data.id;
  await get(`groups/${groupId}`,tokenB).expect(404);
  const i = (await post(`groups/${groupId}/invitations`,{email:'bob@test.local'})).body.data;
  const inviteToken = new URLSearchParams(new URL(i.invitationLink).hash.slice(1)).get('token');
  await post('groups/invitations/respond',{token:inviteToken,accept:true},tokenB).expect(201);
  await patch(`groups/${groupId}/members/${userA}`,{role:'ADMIN'},tokenB).expect(403);
  await post(`groups/${groupId}/expenses`,{payerId:userA,amount:'100',description:'Wrong sum',date:today(),method:'EXACT',splits:[{userId:userA,value:'40'},{userId:userB,value:'40'}]}).expect(400);
  await post(`groups/${groupId}/expenses`,{payerId:userA,amount:'101',description:'Dinner',date:today(),method:'EQUAL',splits:[{userId:userA},{userId:userB}]}).expect(201);
  const g = (await get(`groups/${groupId}`)).body.data; expect(g.expenses[0].splits.map((s:any)=>Number(s.amount)).reduce((a:number,b:number)=>a+b)).toBe(101); debtId = g.debts[0].id; expect(g.debts[0].remaining).toBe('50.00');
 });
 test('settlement reserves debt, rejects overpayment and only creditor confirms', async () => {
  settlementId = (await post(`groups/${groupId}/settlements`,{debtId,amount:'40'},tokenB).expect(201)).body.data.id;
  await post(`groups/${groupId}/settlements`,{debtId,amount:'20'},tokenB).expect(400);
  await patch(`settlements/${settlementId}`,{status:'CONFIRMED'},tokenB).expect(403);
  await Promise.all([patch(`settlements/${settlementId}`,{status:'CONFIRMED'}).expect(200),patch(`settlements/${settlementId}`,{status:'CONFIRMED'}).expect(200)]);
  const g = (await get(`groups/${groupId}`)).body.data; expect(g.debts[0].remaining).toBe('10.00');
  const disputed=(await post(`groups/${groupId}/settlements`,{debtId,amount:'5'},tokenB)).body.data;
  await patch(`settlements/${disputed.id}`,{status:'DISPUTED',note:'Chưa thấy giao dịch'}).expect(200);
  await patch(`settlements/${disputed.id}`,{status:'RESOLVED',note:'Đã đối chiếu; tạo yêu cầu mới'},tokenB).expect(403);
  await patch(`settlements/${disputed.id}`,{status:'RESOLVED',note:'Đã đối chiếu; tạo yêu cầu mới'}).expect(200);
  expect((await get(`groups/${groupId}`)).body.data.debts[0].remaining).toBe('10.00');
 });
 test('recurring execution is idempotent across concurrent retry', async () => {
  const r = (await post('recurring-transactions',{accountId:accountA,type:'INCOME',amount:'1000',description:'Recurring salary',startDate:today(),frequency:'MONTHLY'})).body.data;
  const s = app.get(PlanningService); await Promise.all([s.executeRecurring(r.id,today()),s.executeRecurring(r.id,today())]);
  expect(await db.getRepository(RecurringExecution).countBy({ruleId:r.id})).toBe(1);
 });
 test('BullMQ worker executes a real Redis-backed recurring job', async () => {
  const { QueueEvents } = await import('bullmq'); const { getQueueToken } = await import('@nestjs/bullmq'); const { redisOptions } = await import('../src/config/env');
  const queue = app.get(getQueueToken('tasks')); const events = new QueueEvents('tasks',{connection:redisOptions(),prefix:database}); await events.waitUntilReady();
  try {
   const r=(await post('recurring-transactions',{accountId:accountA,type:'INCOME',amount:'250',description:'Queued salary',startDate:today(),frequency:'WEEKLY'})).body.data;
   const job=await queue.add('recurring',{id:r.id,date:today()},{jobId:`test-recurring-${r.id}`}); await job.waitUntilFinished(events,10000);
   expect(await db.getRepository(RecurringExecution).countBy({ruleId:r.id})).toBe(1);
  } finally { await events.close(); }
 });
 test('saving contributions and withdrawal conserve total cash and cannot exceed reserved money', async () => {
  const g = (await post('saving-goals',{name:'Laptop',targetAmount:'1000',targetDate:today()})).body.data;
  const key = randomUUID(); const before = (await get(`accounts/${accountA}`)).body.data.balance;
  await post(`saving-goals/${g.id}/contributions`,{accountId:accountA,amount:'500',type:'DEPOSIT'},tokenA,key).expect(201);
  await post(`saving-goals/${g.id}/contributions`,{accountId:accountA,amount:'500',type:'DEPOSIT'},tokenA,key).expect(201);
  await post(`saving-goals/${g.id}/contributions`,{accountId:accountA,amount:'600',type:'WITHDRAW'}).expect(400);
  await post(`saving-goals/${g.id}/contributions`,{accountId:accountA,amount:'500',type:'WITHDRAW'}).expect(201);
  expect((await get(`accounts/${accountA}`)).body.data.balance).toBe(before);
 });
 test('anomaly detection flags duplicates without deleting them', async () => {
  const body={accountId:accountA,type:'EXPENSE',amount:'100',description:'Duplicate test',merchant:'Test merchant',date:today()};
  await post('transactions',body); const t=(await post('transactions',body)).body.data;
  const engine=app.get(AnomalyService); await engine.analyze(t.id); await engine.analyze(t.id);
  expect(await db.getRepository(Alert).countBy({userId:userA,type:'DUPLICATE_TRANSACTION'})).toBeGreaterThan(0);
  expect((await get(`transactions/${t.id}`)).body.data.deleted).toBe(false);
 });
 test('notifications are owned; security links are not exposed in app list', async () => {
  const notifications=(await get('notifications')).body.data.items; expect(notifications.length).toBeGreaterThan(0);
  await patch(`notifications/${notifications[0].id}/read`,{read:true}).expect(200);
  await db.manager.save(Notification,db.manager.create(Notification,{userId:userA,title:'Reset',message:'secret link',type:'SECURITY_LINK',dedupeKey:randomUUID()}));
  const list=(await get('notifications')).body.data.items; expect(list.some((n:any)=>n.type==='SECURITY_LINK')).toBe(false);
  const b=(await get('notifications',tokenB)).body.data.items; expect(b.every((n:any)=>n.userId===userB)).toBe(true);
  await remove(`notifications/${notifications[0].id}`).expect(200); expect((await get('notifications')).body.data.items.some((n:any)=>n.id===notifications[0].id)).toBe(false);
 });
 test('email verification and password reset tokens expire, rotate and are one use',async()=>{
  const email='reset@test.local';await post('auth/register',{name:'Reset Test',email,password}).expect(201);
  const login=await app.get(AuthService).login({email,password},{ip:'test',userAgent:'reset-precondition'});const secret=randomBytes(32).toString('hex');
  await db.manager.save(SecurityToken,db.manager.create(SecurityToken,{userId:login.user.id,purpose:'VERIFY',tokenHash:digest(secret),expiresAt:new Date(Date.now()+60000)}));
  await post('auth/verify-email',{token:secret}).expect(201);await post('auth/verify-email',{token:secret}).expect(400);
  const expired=randomBytes(32).toString('hex');await db.manager.save(SecurityToken,db.manager.create(SecurityToken,{userId:login.user.id,purpose:'VERIFY',tokenHash:digest(expired),expiresAt:new Date(Date.now()-60000)}));await post('auth/verify-email',{token:expired}).expect(400);
  const reset=randomBytes(32).toString('hex');const changed=randomBytes(18).toString('base64url');
  await db.manager.save(SecurityToken,db.manager.create(SecurityToken,{userId:login.user.id,purpose:'RESET',tokenHash:digest(reset),expiresAt:new Date(Date.now()+60000)}));
  await post('auth/reset-password',{token:reset,password:changed}).expect(201);await post('auth/reset-password',{token:reset,password:changed}).expect(400);
  await get('accounts',login.accessToken).expect(401);await post('auth/login',{email,password:changed}).expect(201);
 });
 test('notification templates require admin and preserve domain message',async()=>{
  await get('admin/notification-templates').expect(403);
  const templates=(await get('admin/notification-templates',adminToken)).body.data;expect(templates.length).toBeGreaterThan(0);
  await patch('admin/notification-templates',{templates:[{type:'SYSTEM',title:'Thông báo',message:'Không còn thông tin động'}]},adminToken).expect(400);
  await patch('admin/notification-templates',{templates:[{type:'SYSTEM',title:'{{title}}',message:'Smart Expense: {{message}}'}]},adminToken).expect(200);
 });
 test('refresh rotates once and denies replay', async () => {
  const refreshed=await post('auth/refresh',{refreshToken:refreshA}).expect(201); await post('auth/refresh',{refreshToken:refreshA}).expect(401); tokenA=refreshed.body.data.accessToken;
 });
 test('admin privacy, consent withdrawal and audit metadata', async () => {
  expect((await get('admin/alerts',adminToken)).body.data.total).toBe(0);
  await patch('auth/profile',{preferences:{email:false,shareAlertsWithAdmin:true}}).expect(200);
  expect((await get('admin/alerts',adminToken)).body.data.total).toBeGreaterThan(0);
  await patch('auth/profile',{preferences:{email:false,shareAlertsWithAdmin:false}}).expect(200);
  expect((await get('admin/alerts',adminToken)).body.data.total).toBe(0);
  const audit=(await get('admin/audit-logs',adminToken)).body.data.items; expect(audit.every((a:any)=>a.beforeData===undefined&&a.afterData===undefined)).toBe(true);
  await get(`transactions/${expense}`,adminToken).expect(404);
 });
 test('locked users cannot use existing access or refresh tokens', async () => {
  await patch(`admin/users/${userB}/lock`,{locked:true},adminToken).expect(200);
  await get('accounts',tokenB).expect(401); await post('auth/refresh',{refreshToken:refreshB}).expect(401);
  await post('auth/login',{email:'bob@test.local',password}).expect(401); await patch(`admin/users/${userB}/lock`,{locked:false},adminToken).expect(200);
 });
});
function today() { return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()); }
