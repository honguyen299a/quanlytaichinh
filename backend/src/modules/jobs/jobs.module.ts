import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { PlanningModule } from '../planning/planning.module';
import { AnomalyService } from './anomaly.service';
import { JobsScheduler, TasksWorker } from './jobs.service';
@Module({ imports: [PlanningModule, BullModule.registerQueue({ name: 'tasks', defaultJobOptions: { attempts: 5, backoff: { type: 'exponential', delay: 5000 }, removeOnComplete: { age: 7 * 86400, count: 10000 }, removeOnFail: { age: 30 * 86400, count: 5000 } } })], providers: [AnomalyService, JobsScheduler, TasksWorker], exports: [BullModule] })
export class JobsModule {}
