import { Body, Controller, Delete, Get, MessageEvent, Param, ParseUUIDPipe, Patch, Query, Sse, UnauthorizedException } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';
import { DataSource } from 'typeorm';
import { interval, startWith, switchMap, Observable } from 'rxjs';
import { Notification, Session, User } from '../../database/entities';
import { CurrentUser, PageQuery, Principal, pageResult } from '../../common/http';
export class ReadDto { @ApiProperty() @IsBoolean() read: boolean; }
@ApiBearerAuth() @ApiTags('Notifications') @Controller('notifications')
export class NotificationsController {
 constructor(private db: DataSource) {}
 @Get() async list(@CurrentUser() u: Principal, @Query() q: PageQuery) {
   const b = this.db.getRepository(Notification).createQueryBuilder('n').where('n.userId = :userId AND n.deleted = false AND n.type != :security', { userId: u.id, security: 'SECURITY_LINK' });
   if (q.search) b.andWhere('(n.title LIKE :s OR n.message LIKE :s)', { s: `%${q.search}%` });
   const sort=q.sort==='name'?'title':q.sort==='title'?'title':'createdAt';
   const [items, total] = await b.orderBy(`n.${sort}`, q.order).skip((q.page - 1) * q.limit).take(q.limit).getManyAndCount(); return pageResult(items, total, q);
 }
 @Sse('stream') stream(@CurrentUser() u: Principal): Observable<MessageEvent> {
   return interval(5000).pipe(startWith(0), switchMap(async () => {
     const session = await this.db.manager.findOneBy(Session, { id: u.sessionId, revoked: false }); const user = await this.db.manager.findOneBy(User, { id: u.id, locked: false });
     if (!session || !user || session.expiresAt < new Date()) throw new UnauthorizedException();
     const unread = await this.db.getRepository(Notification).createQueryBuilder('n').where('n.userId = :id AND n.read = false AND n.deleted = false AND n.type != :type', { id: u.id, type: 'SECURITY_LINK' }).getCount();
     return { data: { unread }, type: 'notifications' };
   }));
 }
 @Patch('read-all') async all(@CurrentUser() u: Principal) { await this.db.getRepository(Notification).update({ userId: u.id, read: false }, { read: true }); return { message: 'Đã đánh dấu tất cả đã đọc.' }; }
 @Patch(':id/read') async read(@CurrentUser() u: Principal, @Param('id', ParseUUIDPipe) id: string, @Body() d: ReadDto) { await this.db.getRepository(Notification).update({ id, userId: u.id }, { read: d.read }); return { message: 'Đã cập nhật.' }; }
 @Delete(':id') async remove(@CurrentUser() u: Principal, @Param('id', ParseUUIDPipe) id: string) {
   // Soft deletion hides the in-app item while preserving the durable email outbox.
   await this.db.getRepository(Notification).createQueryBuilder().update().set({ deleted: true }).where('id = :id AND userId = :userId AND type != :security', { id, userId: u.id, security: 'SECURITY_LINK' }).execute(); return { message: 'Đã xóa thông báo.' };
 }
}
