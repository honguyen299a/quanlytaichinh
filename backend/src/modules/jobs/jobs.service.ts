import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { InjectQueue, Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { Cron } from '@nestjs/schedule';
import { Job, Queue } from 'bullmq';
import { DataSource, IsNull } from 'typeorm';
import Redis from 'ioredis';
import nodemailer from 'nodemailer';
import { Debt, Notification, RecurringRule, SavingGoal, Transaction, User } from '../../database/entities';
import { redisOptions } from '../../config/env';
import { today, dec } from '../../common/money';
import { PlanningService, notify } from '../planning/planning.service';
import { AnomalyService } from './anomaly.service';

export async function assertRedis() {
  const client = new Redis({ ...redisOptions(), lazyConnect: true, connectTimeout: 3000, maxRetriesPerRequest: 0, retryStrategy: () => null });
  client.on('error', () => {});
  try { await client.connect(); await client.ping(); }
  catch { throw new Error(`REDIS_CONFIGURATION_ERROR: Không kết nối được Redis tại ${redisOptions().host}:${redisOptions().port}. Khởi động dịch vụ Memurai/Redis và kiểm tra REDIS_HOST, REDIS_PORT, REDIS_PASSWORD trong .env.`); }
  finally { client.disconnect(); }
}
@Injectable()
export class JobsScheduler implements OnModuleInit {
  private logger = new Logger(JobsScheduler.name);
  constructor(@InjectQueue('tasks') private queue: Queue, private db: DataSource) {}
  async onModuleInit() { await this.tick(); }
  @Cron('0 * * * * *', { timeZone: 'Asia/Ho_Chi_Minh', waitForCompletion: true })
  async tick() {
    try {
      const minute = Math.floor(Date.now() / 60000);
      await this.queue.add('monitor', {}, { jobId: `monitor-${minute}` });
      const rules = await this.db.getRepository(RecurringRule).createQueryBuilder('r').where('r.active = true AND r.nextDate <= :today', { today: today() }).take(200).getMany();
      for (const r of rules) await this.queue.add('recurring', { id: r.id, date: r.nextDate }, { jobId: `recurring-${r.id}-${r.nextDate}` });
      const transactions = await this.db.manager.find(Transaction, { where: { analyzedAt: IsNull(), deleted: false }, order: { createdAt: 'ASC' }, take: 500 });
      for (const t of transactions) await this.queue.add('anomaly', { id: t.id }, { jobId: `anomaly-${t.id}-${t.updatedAt.getTime()}` });
      const mails = await this.db.getRepository(Notification).createQueryBuilder('n').where('n.emailRequired = true AND n.emailSentAt IS NULL AND n.emailAttempts < 10 AND (n.emailNextAttemptAt IS NULL OR n.emailNextAttemptAt <= :now)', { now: new Date() }).take(100).getMany();
      if (process.env.SMTP_HOST) for (const n of mails) await this.queue.add('email', { id: n.id }, { jobId: `email-${n.id}-${n.emailAttempts}` });
    } catch { this.logger.error('SCHEDULER_ERROR: Kiểm tra MySQL/Redis và dashboard Jobs.'); }
  }
}
@Processor('tasks', { concurrency: 4 })
export class TasksWorker extends WorkerHost {
  private logger = new Logger(TasksWorker.name);
  constructor(private db: DataSource, private planning: PlanningService, private anomaly: AnomalyService) { super(); }
  async process(job: Job) {
    this.logger.log(`Processing ${job.name} ${job.id}`);
    if (job.name === 'recurring') return this.planning.executeRecurring(job.data.id, job.data.date);
    if (job.name === 'anomaly') return this.anomaly.analyze(job.data.id);
    if (job.name === 'email') return this.email(job.data.id);
    if (job.name === 'monitor') {
      await this.planning.monitorBudgets();
      const week = Math.floor(Date.now() / (7 * 86400000));
      const debts = await this.db.getRepository(Debt).createQueryBuilder('d').where('d.remaining > 0 AND d.createdAt < :due', { due: new Date(Date.now() - 7 * 86400000) }).getMany();
      for (const d of debts) await notify(this.db.manager, d.debtorId, 'Nhắc thanh toán', `Bạn còn ${d.remaining} VNĐ công nợ nhóm.`, 'SETTLEMENT_REMINDER', `debt-reminder-${d.id}-${week}`);
      const goals = await this.db.manager.findBy(SavingGoal, { status: 'ACTIVE' });
      for (const g of goals) if (g.targetDate <= nextWeek() && dec(g.currentAmount).lt(g.targetAmount)) await notify(this.db.manager, g.userId, 'Mục tiêu sắp đến hạn', `${g.name} còn thiếu ${dec(g.targetAmount).minus(g.currentAmount).toFixed(2)} VNĐ.`, 'GOAL_RISK', `goal-risk-${g.id}-${week}`);
    }
  }
  private async email(id: string) {
    const n = await this.db.manager.findOneBy(Notification, { id }); if (!n || n.emailSentAt || !n.emailRequired) return;
    const user = await this.db.manager.findOneByOrFail(User, { id: n.userId });
    if (user.locked) return;
    const p = user.preferences;
    const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: 'numeric', hourCycle: 'h23' }).format(new Date()));
    if (n.type !== 'SECURITY_LINK' && p?.quietStart !== undefined && p?.quietEnd !== undefined) {
      const quiet = p.quietStart < p.quietEnd ? hour >= p.quietStart && hour < p.quietEnd : p.quietStart !== p.quietEnd && (hour >= p.quietStart || hour < p.quietEnd);
      if (quiet) { await this.db.manager.update(Notification, { id }, { emailNextAttemptAt: new Date(Date.now() + 3600000) }); return; }
    }
    if (!process.env.SMTP_HOST) throw new Error('SMTP_CONFIGURATION_ERROR');
    const transport = nodemailer.createTransport({ host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT || 587), secure: Number(process.env.SMTP_PORT) === 465, auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined, connectionTimeout: 10000, socketTimeout: 15000 });
    try {
      await transport.sendMail({ from: process.env.SMTP_FROM, to: user.email, subject: n.title, text: n.message, messageId: `<${n.id}@smart-expense.local>` });
      await this.db.manager.update(Notification, { id }, { emailSentAt: new Date(), ...(n.type === 'SECURITY_LINK' ? { message: 'Liên kết bảo mật đã gửi qua email.' } : {}) });
    } catch { await this.db.manager.increment(Notification, { id }, 'emailAttempts', 1); throw new Error('SMTP_DELIVERY_ERROR: Kiểm tra cấu hình SMTP.'); }
    finally { transport.close(); }
  }
  @OnWorkerEvent('failed') failed(job: Job | undefined) { this.logger.error(`Job failed: ${job?.name} ${job?.id}; attempts=${job?.attemptsMade}`); }
}
function nextWeek() { const d = new Date(today() + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 7); return d.toISOString().slice(0, 10); }
