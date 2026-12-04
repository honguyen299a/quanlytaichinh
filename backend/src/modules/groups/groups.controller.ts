import { Body, Controller, Delete, Get, Headers, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiTags } from '@nestjs/swagger';
import { CurrentUser, Principal } from '../../common/http';
import { GroupsService } from './groups.service';
import { GroupDto, GroupExpenseDto, GroupPatchDto, InvitationAcceptDto, InviteDto, MemberDto, OwnerDto, SettlementDto, SettlementPatchDto } from './groups.dto';
@ApiBearerAuth() @ApiTags('Groups') @Controller('groups')
export class GroupsController {
 constructor(private s: GroupsService) {}
 @Get() list(@CurrentUser() u: Principal) { return this.s.list(u.id); }
 @Post() create(@CurrentUser() u: Principal, @Body() d: GroupDto) { return this.s.create(u.id, d); }
 @Post('invitations/respond') respond(@CurrentUser() u: Principal, @Body() d: InvitationAcceptDto) { return this.s.accept(u.id, u.email, d.token, d.accept); }
 @Get(':id') detail(@CurrentUser() u: Principal, @Param('id', ParseUUIDPipe) id: string) { return this.s.detail(u.id, id); }
 @Patch(':id') patch(@CurrentUser() u: Principal, @Param('id', ParseUUIDPipe) id: string, @Body() d: GroupPatchDto) { return this.s.patch(u.id, id, d); }
 @Post(':id/invitations') invite(@CurrentUser() u: Principal, @Param('id', ParseUUIDPipe) id: string, @Body() d: InviteDto) { return this.s.invite(u.id, id, d.email); }
 @Patch(':id/members/:userId') member(@CurrentUser() u: Principal, @Param('id', ParseUUIDPipe) id: string, @Param('userId', ParseUUIDPipe) target: string, @Body() d: MemberDto) { return this.s.memberRole(u.id, id, target, d.role); }
 @Delete(':id/members/:userId') remove(@CurrentUser() u: Principal, @Param('id', ParseUUIDPipe) id: string, @Param('userId', ParseUUIDPipe) target: string) { return this.s.removeMember(u.id, id, target); }
 @Post(':id/owner') owner(@CurrentUser() u: Principal, @Param('id', ParseUUIDPipe) id: string, @Body() d: OwnerDto) { return this.s.changeOwner(u.id, id, d.userId); }
 @ApiHeader({ name: 'Idempotency-Key', required: true }) @Post(':id/expenses') expense(@CurrentUser() u: Principal, @Param('id', ParseUUIDPipe) id: string, @Body() d: GroupExpenseDto, @Headers('idempotency-key') key: string) { return this.s.expense(u.id, id, d, key); }
 @Post(':id/expenses/:expenseId/approve') approve(@CurrentUser() u: Principal, @Param('id', ParseUUIDPipe) id: string, @Param('expenseId', ParseUUIDPipe) expense: string) { return this.s.approve(u.id, id, expense); }
 @ApiHeader({ name: 'Idempotency-Key', required: true }) @Post(':id/settlements') settle(@CurrentUser() u: Principal, @Param('id', ParseUUIDPipe) id: string, @Body() d: SettlementDto, @Headers('idempotency-key') key: string) { return this.s.settle(u.id, id, d, key); }
}
@ApiBearerAuth() @ApiTags('Settlements') @Controller('settlements')
export class SettlementsController {
 constructor(private s: GroupsService) {}
 @Patch(':id') patch(@CurrentUser() u: Principal, @Param('id', ParseUUIDPipe) id: string, @Body() d: SettlementPatchDto) { return this.s.confirm(u.id, id, d); }
}
