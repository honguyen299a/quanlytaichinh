import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { DataSource } from 'typeorm';
import { Public } from './common/http';
@ApiTags('Health') @Controller('health')
export class HealthController {
 constructor(private db: DataSource, @InjectQueue('tasks') private queue: Queue) {}
 @Public() @Get() async check() {
  try { await this.db.query('SELECT 1'); await this.queue.getJobCounts('waiting'); return { ready: true, mysql: 'up', redis: 'up', smtpConfigured: !!process.env.SMTP_HOST }; }
  catch { throw new ServiceUnavailableException('SERVICE_CONFIGURATION_ERROR: Kiểm tra MySQL và Redis local.'); }
 }
}
