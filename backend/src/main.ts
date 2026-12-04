import 'reflect-metadata';
import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { validateEnv } from './config/env';
import { assertRedis } from './modules/jobs/jobs.service';
import { configureApp } from './bootstrap';
async function bootstrap() {
  validateEnv(); await assertRedis();
  const { AppModule } = await import('./app.module');
  const app = await NestFactory.create(AppModule);
  configureApp(app); await app.listen(Number(process.env.PORT || 3000), '127.0.0.1');
  Logger.log(`API http://localhost:${process.env.PORT || 3000}/api/v1 · Swagger /api/docs`, 'Bootstrap');
}
bootstrap().catch((e: Error) => { Logger.error(e.message, undefined, 'Startup'); process.exitCode = 1; });
