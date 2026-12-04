import { BadRequestException, ConflictException, Injectable, UnauthorizedException, ServiceUnavailableException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { DataSource } from 'typeorm';
import { compare, hash } from 'bcryptjs';
import { createHash, randomBytes } from 'crypto';
import { User, Session, SecurityToken, Notification, Attachment, Alert } from '../../database/entities';
import { LoginDto, RegisterDto, ProfileDto } from './auth.dto';
import { Principal } from '../../common/http';
import { audit } from '../../common/audit';
import { vnd } from '../../common/money';
export const digest = (s: string) => createHash('sha256').update(s).digest('hex');
export const safeUser = (u: User) => ({ id: u.id, email: u.email, name: u.name, role: u.role, locked: u.locked, emailVerified: u.emailVerified, avatarId: u.avatarId, preferences: u.preferences, createdAt: u.createdAt });

@Injectable()
export class AuthService {
  constructor(private db: DataSource, private jwt: JwtService) {}
  async register(dto: RegisterDto) {
    if (Buffer.byteLength(dto.password, 'utf8') > 72) throw new BadRequestException('Mật khẩu tối đa 72 byte UTF-8.');
    const email = dto.email.trim().toLowerCase();
    if (await this.db.getRepository(User).existsBy({ email })) throw new ConflictException('Email đã được sử dụng.');
    const passwordHash = await hash(dto.password, 12);
    const user = await this.db.transaction(async em => {
      const u = await em.save(User, em.create(User, { email, name: dto.name.trim(), passwordHash, preferences: { email: false, largeTransaction: '5000000', lowBalance: '100000' } }));
      await audit(em, u.id, 'REGISTER', 'User', u.id);
      return u;
    });
    if (process.env.SMTP_HOST) await this.issueSecurityToken(user, 'VERIFY');
    return safeUser(user);
  }
  async login(dto: LoginDto, meta: { ip: string; userAgent: string }) {
    const user = await this.db.getRepository(User).createQueryBuilder('u').addSelect('u.passwordHash').where('u.email = :email', { email: dto.email.toLowerCase().trim() }).getOne();
    // Always perform a hash comparison, including for unknown emails.
    const valid = await compare(dto.password, user?.passwordHash || '$2b$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW');
    if (!user || !valid || user.locked) throw new UnauthorizedException('Email/mật khẩu không đúng hoặc tài khoản đã khóa.');
    return this.db.transaction(async em => {
      const s = await em.save(Session, em.create(Session, { userId: user.id, refreshHash: '', expiresAt: new Date(Date.now() + 7 * 86400000), userAgent: meta.userAgent.slice(0, 200), ip: meta.ip.slice(0, 64) }));
      const tokens = await this.tokens(user.id, s.id);
      s.refreshHash = digest(tokens.refreshToken);
      await em.save(s);
      await audit(em, user.id, 'LOGIN', 'Session', s.id, null, null, meta);
      return { ...tokens, user: safeUser(user) };
    });
  }
  private async tokens(userId: string, sessionId: string) {
    const accessToken = await this.jwt.signAsync({ sub: userId, sid: sessionId }, { secret: process.env.JWT_SECRET, expiresIn: '15m' });
    const refreshToken = await this.jwt.signAsync({ sub: userId, sid: sessionId, nonce: randomBytes(16).toString('hex') }, { secret: process.env.JWT_REFRESH_SECRET, expiresIn: '7d' });
    return { accessToken, refreshToken };
  }
  async refresh(token: string) {
    let p: { sub: string; sid: string };
    try { p = await this.jwt.verifyAsync(token, { secret: process.env.JWT_REFRESH_SECRET }); } catch { throw new UnauthorizedException('Refresh token không hợp lệ.'); }
    return this.db.transaction(async em => {
      const session = await em.getRepository(Session).createQueryBuilder('s').addSelect('s.refreshHash').where('s.id = :id', { id: p.sid }).setLock('pessimistic_write').getOne();
      const user = await em.findOneBy(User, { id: p.sub });
      if (!session || session.userId !== p.sub || session.revoked || session.expiresAt < new Date() || !user || user.locked || session.refreshHash !== digest(token)) throw new UnauthorizedException('Refresh token đã hết hạn hoặc đã sử dụng.');
      const tokens = await this.tokens(user.id, session.id);
      session.refreshHash = digest(tokens.refreshToken);
      session.expiresAt = new Date(Date.now() + 7 * 86400000);
      await em.save(session);
      return { ...tokens, user: safeUser(user) };
    });
  }
  async logout(p: Principal, all = false) {
    return this.db.transaction(async em => {
      await em.update(Session, all ? { userId: p.id } : { id: p.sessionId, userId: p.id }, { revoked: true });
      await audit(em, p.id, all ? 'LOGOUT_ALL' : 'LOGOUT', 'Session', all ? null : p.sessionId);
      return { message: 'Đã đăng xuất.' };
    });
  }
  async me(p: Principal) { return safeUser((await this.db.manager.findOneByOrFail(User, { id: p.id }))); }
  async profile(p: Principal, dto: ProfileDto) {
    if (dto.avatarId && !await this.db.getRepository(Attachment).existsBy({ id: dto.avatarId, userId: p.id })) throw new BadRequestException('Ảnh không thuộc tài khoản.');
    if (dto.preferences?.largeTransaction) vnd(dto.preferences.largeTransaction);
    if (dto.preferences?.lowBalance) vnd(dto.preferences.lowBalance, false);
    return this.db.transaction(async em => {
      const u = await em.findOneByOrFail(User, { id: p.id });
      const before = safeUser(u);
      Object.assign(u, dto);
      await em.save(u);
      if (dto.preferences?.shareAlertsWithAdmin !== undefined) await em.update(Alert, { userId: p.id }, { adminVisible: dto.preferences.shareAlertsWithAdmin });
      await audit(em, p.id, 'UPDATE_PROFILE', 'User', p.id, before, safeUser(u));
      return safeUser(u);
    });
  }
  async sessions(p: Principal) { return this.db.getRepository(Session).find({ where: { userId: p.id, revoked: false }, order: { createdAt: 'DESC' }, take: 100 }); }
  async revoke(p: Principal, id: string) { await this.db.transaction(async em => { await em.update(Session, { id, userId: p.id }, { revoked: true }); await audit(em, p.id, 'REVOKE_SESSION', 'Session', id); }); return { message: 'Đã thu hồi phiên.' }; }
  async forgot(email: string) {
    if (!process.env.SMTP_HOST) throw new ServiceUnavailableException('SMTP_CONFIGURATION_ERROR: Cần cấu hình SMTP để khôi phục mật khẩu.');
    const user = await this.db.getRepository(User).findOneBy({ email: email.toLowerCase().trim(), locked: false });
    if (user) await this.issueSecurityToken(user, 'RESET');
    return { message: 'Nếu email tồn tại, hướng dẫn sẽ được gửi đến hộp thư.' };
  }
  async resend(p: Principal) {
    if (!process.env.SMTP_HOST) throw new ServiceUnavailableException('SMTP_CONFIGURATION_ERROR: Chưa cấu hình SMTP.');
    const user = await this.db.getRepository(User).findOneByOrFail({ id: p.id });
    if (!user.emailVerified) await this.issueSecurityToken(user, 'VERIFY');
    return { message: 'Đã gửi hướng dẫn xác minh email.' };
  }
  private async issueSecurityToken(user: User, purpose: string) {
    const token = randomBytes(32).toString('hex');
    await this.db.transaction(async em => {
      await em.update(SecurityToken, { userId: user.id, purpose, used: false }, { used: true });
      const row = await em.save(SecurityToken, em.create(SecurityToken, { userId: user.id, purpose, tokenHash: digest(token), expiresAt: new Date(Date.now() + 30 * 60000) }));
      const link = `${process.env.FRONTEND_URL}/${purpose === 'RESET' ? 'reset-password' : 'verify-email'}#token=${token}`;
      await em.save(Notification, em.create(Notification, { userId: user.id, title: purpose === 'RESET' ? 'Đặt lại mật khẩu' : 'Xác minh email', message: `Liên kết có hiệu lực 30 phút: ${link}`, type: 'SECURITY_LINK', dedupeKey: `security-${row.id}`, emailRequired: true }));
    });
  }
  async consume(token: string, purpose: string, password?: string) {
    if (password && Buffer.byteLength(password, 'utf8') > 72) throw new BadRequestException('Mật khẩu tối đa 72 byte UTF-8.');
    const passwordHash = password ? await hash(password, 12) : undefined;
    return this.db.transaction(async em => {
      const row = await em.getRepository(SecurityToken).createQueryBuilder('t').where('t.tokenHash = :hash AND t.purpose = :purpose', { hash: digest(token), purpose }).setLock('pessimistic_write').getOne();
      if (!row || row.used || row.expiresAt < new Date()) throw new BadRequestException('Liên kết hết hạn hoặc đã sử dụng.');
      row.used = true;
      await em.save(row);
      await em.update(User, { id: row.userId }, passwordHash ? { passwordHash } : { emailVerified: true });
      if (passwordHash) await em.update(Session, { userId: row.userId }, { revoked: true });
      await audit(em, row.userId, purpose === 'RESET' ? 'RESET_PASSWORD' : 'VERIFY_EMAIL', 'User', row.userId);
      return { message: 'Thao tác thành công.' };
    });
  }
  async changePassword(p: Principal, current: string, password: string) {
    const user = await this.db.getRepository(User).createQueryBuilder('u').addSelect('u.passwordHash').where('u.id = :id', { id: p.id }).getOneOrFail();
    if (!await compare(current, user.passwordHash)) throw new BadRequestException('Mật khẩu hiện tại không đúng.');
    if (Buffer.byteLength(password, 'utf8') > 72) throw new BadRequestException('Mật khẩu tối đa 72 byte UTF-8.');
    const passwordHash = await hash(password, 12);
    await this.db.transaction(async em => {
      await em.update(User, { id: p.id }, { passwordHash });
      await em.update(Session, { userId: p.id }, { revoked: true });
      await audit(em, p.id, 'CHANGE_PASSWORD', 'User', p.id);
    });
    return { message: 'Đã đổi mật khẩu. Vui lòng đăng nhập lại.' };
  }
}
