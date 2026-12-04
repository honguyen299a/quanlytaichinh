import { BadRequestException, Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsInt, IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength, IsIn, ValidateNested, ArrayMinSize, ArrayMaxSize } from 'class-validator';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { DataSource, In } from 'typeorm';
import { Type } from 'class-transformer';
import { AdminOnly, CurrentUser, PageQuery, Principal, pageResult } from '../../common/http';
import { Alert, AuditLog, ExpenseGroup, Session, SystemSetting, User } from '../../database/entities';
import { audit } from '../../common/audit';
import { safeUser } from '../auth/auth.service';
import { FinanceService } from '../finance/finance.service';
import { CategoryDto, CategoryPatchDto } from '../finance/finance.dto';
import { PlanningService } from '../planning/planning.service';
import { AlertPatchDto } from '../planning/planning.dto';
import { defaultTemplates, notificationTypes } from '../../common/notification-templates';
class LockDto { @ApiProperty() @IsBoolean() locked: boolean; }
class AssignDto { @ApiProperty() @IsString() @MaxLength(36) assignedTo: string; }
class AnomalyConfigDto {
 @ApiProperty() @IsNumber() @Min(1.1) @Max(100) spikeMultiplier: number;
 @ApiProperty() @IsNumber() @Min(1.1) @Max(100) categoryMultiplier: number;
 @ApiProperty() @IsString() @MaxLength(18) largeTransaction: string;
 @ApiProperty() @IsString() @MaxLength(18) lowBalance: string;
}
class SettingsDto {
 @ApiProperty() @IsArray() @ArrayMinSize(1) @ArrayMaxSize(10) @IsNumber({}, { each: true }) @Min(1, { each: true }) @Max(1000, { each: true }) budgetThresholds: number[];
 @ApiProperty({ type: AnomalyConfigDto }) @ValidateNested() @Type(() => AnomalyConfigDto) anomaly: AnomalyConfigDto;
}
class NotificationTemplateDto {
 @ApiProperty({enum: notificationTypes}) @IsIn(notificationTypes) type: string;
 @ApiProperty() @IsString() @MinLength(1) @MaxLength(150) title: string;
 @ApiProperty() @IsString() @MinLength(1) @MaxLength(2000) message: string;
}
class TemplatesDto { @ApiProperty({type:[NotificationTemplateDto]}) @IsArray() @ArrayMinSize(1) @ArrayMaxSize(30) @ValidateNested({each:true}) @Type(()=>NotificationTemplateDto) templates: NotificationTemplateDto[]; }
@AdminOnly() @ApiBearerAuth() @ApiTags('Admin') @Controller('admin')
export class AdminController {
 constructor(private db: DataSource, private finance: FinanceService, private planning: PlanningService, @InjectQueue('tasks') private queue: Queue) {}
 @Get('dashboard') async dashboard() {
   const [users, lockedUsers, groups, alerts, criticalAlerts, jobs] = await Promise.all([this.db.manager.count(User), this.db.manager.countBy(User, { locked: true }), this.db.manager.count(ExpenseGroup), this.db.manager.countBy(Alert, { adminVisible: true }), this.db.manager.countBy(Alert, { adminVisible: true, severity: 'CRITICAL' }), this.queue.getJobCounts('waiting', 'active', 'completed', 'failed', 'delayed')]);
   return { users, activeUsers: users - lockedUsers, lockedUsers, groups, alerts, criticalAlerts, jobs, privacyPolicy: 'Chỉ hiển thị cảnh báo được người dùng đồng ý chia sẻ; không truy cập giao dịch riêng tư.' };
 }
 @Get('users') async users(@Query() q: PageQuery) {
   const b = this.db.getRepository(User).createQueryBuilder('u'); if (q.search) b.where('(u.name LIKE :s OR u.email LIKE :s)', { s: `%${q.search}%` });
   const [items, total] = await b.orderBy('u.createdAt', q.order).skip((q.page - 1) * q.limit).take(q.limit).getManyAndCount(); return pageResult(items.map(safeUser), total, q);
 }
 @Patch('users/:id/lock') async lock(@CurrentUser() u: Principal, @Param('id', ParseUUIDPipe) id: string, @Body() d: LockDto) {
   if (id === u.id) throw new BadRequestException('Không thể tự khóa tài khoản quản trị.');
   return this.db.transaction(async em => {
     const target = await em.findOne(User, { where: { id }, lock: { mode: 'pessimistic_write' } }); if (!target) throw new BadRequestException('Người dùng không tồn tại.');
     if (target.role === 'ADMIN') throw new BadRequestException('Không thể khóa quản trị viên bằng thao tác này.');
     target.locked = d.locked; await em.save(target); if (d.locked) await em.update(Session, { userId: id }, { revoked: true });
     await audit(em, u.id, d.locked ? 'LOCK_USER' : 'UNLOCK_USER', 'User', id); return safeUser(target);
   });
 }
 @Get('alerts') alerts(@CurrentUser() u: Principal, @Query() q: PageQuery) { return this.planning.alerts(u.id, q, true); }
 @Patch('alerts/:id') alert(@CurrentUser() u: Principal, @Param('id', ParseUUIDPipe) id: string, @Body() d: AlertPatchDto) { return this.planning.patchAlert(u.id, id, d, true); }
 @Patch('alerts/:id/assign') async assign(@CurrentUser() u: Principal, @Param('id', ParseUUIDPipe) id: string, @Body() d: AssignDto) {
   if (!await this.db.getRepository(User).existsBy({ id: d.assignedTo, role: 'ADMIN', locked: false })) throw new BadRequestException('Chỉ gán cho quản trị viên đang hoạt động.');
   await this.db.transaction(async em => { const a = await em.findOneBy(Alert, { id, adminVisible: true }); if (!a) throw new BadRequestException('Cảnh báo không được phép truy cập.'); a.assignedTo = d.assignedTo; await em.save(a); await audit(em, u.id, 'ASSIGN_ALERT', 'Alert', id, null, { assignedTo: d.assignedTo }); }); return { message: 'Đã phân công.' };
 }
 @Post('categories') category(@CurrentUser() u: Principal, @Body() d: CategoryDto) { return this.finance.createCategory(null, d, u.id); }
 @Patch('categories/:id') patchCategory(@CurrentUser() u: Principal, @Param('id', ParseUUIDPipe) id: string, @Body() d: CategoryPatchDto) { return this.finance.patchCategory(null, id, d, u.id); }
 @Get('system-settings') settings() { return this.db.manager.find(SystemSetting, { where: {key:In(['budgetThresholds','anomaly'])}, order: { key: 'ASC' } }); }
 @Get('notification-templates') async templates() { const row = await this.db.manager.findOneBy(SystemSetting,{key:'notificationTemplates'}); return row?.value || defaultTemplates(); }
 @Patch('notification-templates') async saveTemplates(@CurrentUser() u: Principal, @Body() d: TemplatesDto) {
   if (new Set(d.templates.map(t=>t.type)).size !== d.templates.length) throw new BadRequestException('Loại template không được trùng.');
   if (d.templates.some(t=>!t.message.includes('{{message}}'))) throw new BadRequestException('Mẫu nội dung cần giữ {{message}} để không làm mất thông tin nghiệp vụ.');
   await this.db.transaction(async em=>{await em.upsert(SystemSetting,{key:'notificationTemplates',value:d.templates},['key']);await audit(em,u.id,'UPDATE_NOTIFICATION_TEMPLATES','SystemSetting',null,null,d);});return {message:'Đã lưu mẫu thông báo.'};
 }
 @Patch('system-settings') async updateSettings(@CurrentUser() u: Principal, @Body() d: SettingsDto) {
   const { vnd } = await import('../../common/money'); vnd(d.anomaly.largeTransaction); vnd(d.anomaly.lowBalance, false);
   await this.db.transaction(async em => { for (const [key, value] of Object.entries(d)) { await em.upsert(SystemSetting, { key, value }, ['key']); } await audit(em, u.id, 'UPDATE_SETTINGS', 'SystemSetting', null, null, d); }); return { message: 'Đã lưu cấu hình.' };
 }
 @Get('audit-logs') async audits(@Query() q: PageQuery) {
   // Admin audit view excludes private finance snapshots.
   const b = this.db.getRepository(AuditLog).createQueryBuilder('a').select(['a.id', 'a.actorId', 'a.action', 'a.entityType', 'a.entityId', 'a.createdAt', 'a.ip']);
   if (q.search) b.where('a.action LIKE :s', { s: `%${q.search}%` });
   const [items, total] = await b.orderBy('a.createdAt', q.order).skip((q.page - 1) * q.limit).take(q.limit).getManyAndCount(); return pageResult(items, total, q);
 }
 @Get('jobs') async jobs() {
   const counts = await this.queue.getJobCounts('waiting', 'active', 'completed', 'failed', 'delayed');
   const failed = await this.queue.getJobs(['failed'], 0, 49, false);
   return { counts, failed: failed.map(j => ({ id: j.id, name: j.name, attemptsMade: j.attemptsMade, timestamp: j.timestamp, failedReason: 'Tác vụ thất bại. Kiểm tra dịch vụ local và cấu hình; có thể thử lại.' })) };
 }
 @Post('jobs/:id/retry') async retry(@CurrentUser() u: Principal, @Param('id') id: string) {
   const job = await this.queue.getJob(id); if (!job || await job.getState() !== 'failed') throw new BadRequestException('Job không ở trạng thái failed.');
   await job.retry(); await audit(this.db.manager, u.id, 'RETRY_JOB', 'Job', null, null, { jobId: id }); return { message: 'Đã đưa job vào hàng đợi.' };
 }
}
