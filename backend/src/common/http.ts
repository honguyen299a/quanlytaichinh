import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Injectable, NestInterceptor, ExecutionContext, CallHandler, createParamDecorator, SetMetadata, CanActivate, UnauthorizedException, ForbiddenException, Logger } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { DataSource } from 'typeorm';
import { Session, User } from '../database/entities';
import { map } from 'rxjs';
import { IsInt, IsOptional, IsString, Max, Min, MaxLength, IsIn, Matches } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Request } from 'express';

export interface Principal { id: string; email: string; role: 'USER' | 'ADMIN'; sessionId: string }
export const CurrentUser = createParamDecorator((_d: unknown, ctx: ExecutionContext): Principal => ctx.switchToHttp().getRequest().user);
export const Public = () => SetMetadata('public', true);
export const AdminOnly = () => SetMetadata('admin', true);

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private reflector: Reflector, private jwt: JwtService, private db: DataSource) {}
  async canActivate(ctx: ExecutionContext) {
    if (this.reflector.getAllAndOverride('public', [ctx.getHandler(), ctx.getClass()])) return true;
    const req = ctx.switchToHttp().getRequest<Request & { user: Principal }>();
    const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
    if (!token) throw new UnauthorizedException('Vui lòng đăng nhập.');
    let payload: { sub: string; sid: string };
    try { payload = await this.jwt.verifyAsync(token, { secret: process.env.JWT_SECRET }); }
    catch { throw new UnauthorizedException('Phiên đăng nhập không hợp lệ hoặc đã hết hạn.'); }
    const session = await this.db.getRepository(Session).findOneBy({ id: payload.sid, userId: payload.sub, revoked: false });
    const user = await this.db.getRepository(User).findOneBy({ id: payload.sub });
    if (!session || session.expiresAt < new Date() || !user || user.locked) throw new UnauthorizedException('Phiên đã thu hồi hoặc tài khoản đã khóa.');
    req.user = { id: user.id, email: user.email, role: user.role, sessionId: session.id };
    if (this.reflector.getAllAndOverride('admin', [ctx.getHandler(), ctx.getClass()]) && user.role !== 'ADMIN') throw new ForbiddenException('Cần quyền quản trị hệ thống.');
    return true;
  }
}
@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(ctx: ExecutionContext, next: CallHandler) { if (ctx.getHandler().name === 'stream') return next.handle(); return next.handle().pipe(map(data => ({ data: data ?? null }))); }
}
@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private logger = new Logger('API');
  catch(error: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse();
    let status = error instanceof HttpException ? error.getStatus() : 500;
    let message: unknown = error instanceof HttpException ? error.getResponse() : 'Lỗi hệ thống. Vui lòng thử lại.';
    const code = (error as { driverError?: { code?: string } })?.driverError?.code;
    if (code === 'ER_DUP_ENTRY') { status = 409; message = 'Dữ liệu hoặc khóa idempotency đã tồn tại.'; }
    if (code === 'ER_ROW_IS_REFERENCED_2' || code === 'ER_NO_REFERENCED_ROW_2') { status = 409; message = 'Dữ liệu đang được sử dụng hoặc tham chiếu không hợp lệ.'; }
    if (status === 500) this.logger.error((error as Error)?.name || 'Unknown error');
    response.status(status).json({ error: { status, message: typeof message === 'object' ? (message as { message: unknown }).message : message }, timestamp: new Date().toISOString() });
  }
}
export class PageQuery {
  @ApiPropertyOptional({ default: 1 }) @Type(() => Number) @IsInt() @Min(1) @IsOptional() page = 1;
  @ApiPropertyOptional({ default: 20 }) @Type(() => Number) @IsInt() @Min(1) @Max(100) @IsOptional() limit = 20;
  @ApiPropertyOptional() @IsString() @MaxLength(100) @IsOptional() search?: string;
  @ApiPropertyOptional({ enum: ['ASC', 'DESC'] }) @IsIn(['ASC', 'DESC']) @IsOptional() order: 'ASC' | 'DESC' = 'DESC';
  @ApiPropertyOptional() @IsString() @MaxLength(40) @IsOptional() sort?: string;
}
export class DateQuery extends PageQuery {
  @ApiPropertyOptional() @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) from?: string;
  @ApiPropertyOptional() @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) to?: string;
}
export const pageResult = <T>(items: T[], total: number, q: PageQuery) => ({ items, total, page: q.page, limit: q.limit, pages: Math.ceil(total / q.limit) });
