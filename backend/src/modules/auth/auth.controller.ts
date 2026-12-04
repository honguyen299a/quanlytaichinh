import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Request } from 'express';
import { AuthService } from './auth.service';
import { ChangePasswordDto, EmailDto, LoginDto, ProfileDto, RefreshDto, RegisterDto, ResetDto, TokenDto } from './auth.dto';
import { CurrentUser, Principal, Public } from '../../common/http';
@ApiTags('Auth') @ApiBearerAuth() @Controller('auth')
export class AuthController {
  constructor(private service: AuthService) {}
  @Public() @Throttle({ default: { limit: 5, ttl: 60000 } }) @Post('register') register(@Body() d: RegisterDto) { return this.service.register(d); }
  @Public() @Throttle({ default: { limit: 5, ttl: 60000 } }) @Post('login') login(@Body() d: LoginDto, @Req() req: Request) { return this.service.login(d, { ip: req.ip || '', userAgent: req.headers['user-agent'] || '' }); }
  @Public() @Post('refresh') refresh(@Body() d: RefreshDto) { return this.service.refresh(d.refreshToken); }
  @Post('logout') logout(@CurrentUser() u: Principal) { return this.service.logout(u); }
  @Post('logout-all') logoutAll(@CurrentUser() u: Principal) { return this.service.logout(u, true); }
  @Get('me') me(@CurrentUser() u: Principal) { return this.service.me(u); }
  @Patch('profile') profile(@CurrentUser() u: Principal, @Body() d: ProfileDto) { return this.service.profile(u, d); }
  @Get('sessions') sessions(@CurrentUser() u: Principal) { return this.service.sessions(u); }
  @Delete('sessions/:id') revoke(@CurrentUser() u: Principal, @Param('id', ParseUUIDPipe) id: string) { return this.service.revoke(u, id); }
  @Public() @Throttle({ default: { limit: 3, ttl: 60000 } }) @Post('forgot-password') forgot(@Body() d: EmailDto) { return this.service.forgot(d.email); }
  @Public() @Post('reset-password') reset(@Body() d: ResetDto) { return this.service.consume(d.token, 'RESET', d.password); }
  @Public() @Post('verify-email') verify(@Body() d: TokenDto) { return this.service.consume(d.token, 'VERIFY'); }
  @Throttle({ default: { limit: 3, ttl: 60000 } }) @Post('resend-verification') resend(@CurrentUser() u: Principal) { return this.service.resend(u); }
  @Post('change-password') change(@CurrentUser() u: Principal, @Body() d: ChangePasswordDto) { return this.service.changePassword(u, d.currentPassword, d.password); }
}
