import { Body, Controller, Delete, Get, Headers, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, PageQuery, Principal } from '../../common/http';
import { PlanningService } from './planning.service';
import { AlertPatchDto, BudgetDto, BudgetPatchDto, ContributionDto, GoalDto, GoalPatchDto, RecurringDto, RecurringPatchDto } from './planning.dto';
@ApiBearerAuth() @ApiTags('Budgets') @Controller('budgets')
export class BudgetsController {
 constructor(private s: PlanningService) {}
 @Get() list(@CurrentUser() u: Principal) { return this.s.budgets(u.id); }
 @Get('forecast') forecast(@CurrentUser() u: Principal) { return this.s.budgets(u.id); }
 @Post() create(@CurrentUser() u: Principal, @Body() d: BudgetDto) { return this.s.createBudget(u.id, d); }
 @Get(':id') get(@CurrentUser() u: Principal, @Param('id', ParseUUIDPipe) id: string) { return this.s.budget(u.id, id); }
 @Get(':id/progress') progress(@CurrentUser() u: Principal, @Param('id', ParseUUIDPipe) id: string) { return this.s.budget(u.id, id); }
 @Patch(':id') patch(@CurrentUser() u: Principal, @Param('id', ParseUUIDPipe) id: string, @Body() d: BudgetPatchDto) { return this.s.patchBudget(u.id, id, d); }
 @Delete(':id') remove(@CurrentUser() u: Principal, @Param('id', ParseUUIDPipe) id: string) { return this.s.patchBudget(u.id, id, { active: false }); }
}
@ApiBearerAuth() @ApiTags('Saving goals') @Controller('saving-goals')
export class GoalsController {
 constructor(private s: PlanningService) {}
 @Get() list(@CurrentUser() u: Principal) { return this.s.goals(u.id); }
 @Post() create(@CurrentUser() u: Principal, @Body() d: GoalDto) { return this.s.createGoal(u.id, d); }
 @Patch(':id') patch(@CurrentUser() u: Principal, @Param('id', ParseUUIDPipe) id: string, @Body() d: GoalPatchDto) { return this.s.patchGoal(u.id, id, d); }
 @Get(':id/contributions') history(@CurrentUser() u: Principal, @Param('id', ParseUUIDPipe) id: string) { return this.s.contributions(u.id, id); }
 @Post(':id/contributions') contribute(@CurrentUser() u: Principal, @Param('id', ParseUUIDPipe) id: string, @Body() d: ContributionDto, @Headers('idempotency-key') key: string) { return this.s.contribute(u.id, id, d, key); }
}
@ApiBearerAuth() @ApiTags('Recurring') @Controller('recurring-transactions')
export class RecurringController {
 constructor(private s: PlanningService) {}
 @Get() list(@CurrentUser() u: Principal) { return this.s.recurring(u.id); }
 @Post() create(@CurrentUser() u: Principal, @Body() d: RecurringDto) { return this.s.createRecurring(u.id, d); }
 @Patch(':id') patch(@CurrentUser() u: Principal, @Param('id', ParseUUIDPipe) id: string, @Body() d: RecurringPatchDto) { return this.s.patchRecurring(u.id, id, d.active); }
 @Delete(':id') remove(@CurrentUser() u: Principal, @Param('id', ParseUUIDPipe) id: string) { return this.s.patchRecurring(u.id, id, false); }
}
@ApiBearerAuth() @ApiTags('Alerts') @Controller('alerts')
export class AlertsController {
 constructor(private s: PlanningService) {}
 @Get() list(@CurrentUser() u: Principal, @Query() q: PageQuery) { return this.s.alerts(u.id, q); }
 @Patch(':id') patch(@CurrentUser() u: Principal, @Param('id', ParseUUIDPipe) id: string, @Body() d: AlertPatchDto) { return this.s.patchAlert(u.id, id, d); }
}
