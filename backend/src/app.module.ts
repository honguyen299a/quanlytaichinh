import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { BullModule } from '@nestjs/bullmq';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { dbOptions, UTCDataSource } from './database/data-source';
import { redisOptions } from './config/env';
import { ApiExceptionFilter, AuthGuard, ResponseInterceptor } from './common/http';
import { AuthModule } from './modules/auth/auth.module';
import { FinanceModule } from './modules/finance/finance.module';
import { PlanningModule } from './modules/planning/planning.module';
import { GroupsModule } from './modules/groups/groups.module';
import { JobsModule } from './modules/jobs/jobs.module';
import { ReportsModule } from './modules/reports/reports.module';
import { NotificationsController } from './modules/notifications/notifications.controller';
import { AttachmentsController } from './modules/attachments/attachments.controller';
import { AdminController } from './modules/admin/admin.controller';
import { HealthController } from './health.controller';
@Module({
 imports: [TypeOrmModule.forRootAsync({useFactory:()=>dbOptions(),dataSourceFactory:async options=>{if(!options)throw new Error('DATABASE_CONFIGURATION_ERROR');return new UTCDataSource(options).initialize();}}), JwtModule.register({ global: true }), ScheduleModule.forRoot(), ThrottlerModule.forRoot([{ ttl: 60000, limit: 120 }]), BullModule.forRoot({ connection: redisOptions(), prefix: process.env.DATABASE_NAME || 'smart_expense' }), AuthModule, FinanceModule, PlanningModule, GroupsModule, JobsModule, ReportsModule],
 controllers: [HealthController, NotificationsController, AttachmentsController, AdminController],
 providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }, { provide: APP_GUARD, useClass: AuthGuard }, { provide: APP_FILTER, useClass: ApiExceptionFilter }, { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor }],
})
export class AppModule {}
