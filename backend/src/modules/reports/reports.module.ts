import { Module, Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { FinanceModule } from '../finance/finance.module';
import { PlanningModule } from '../planning/planning.module';
import { ReportsService } from './reports.service';
import { CurrentUser, Principal } from '../../common/http';
import { TransactionQuery } from '../finance/finance.dto';
@ApiBearerAuth() @ApiTags('Reports') @Controller('reports')
export class ReportsController {
 constructor(private s: ReportsService) {}
 @Get('overview') overview(@CurrentUser() u: Principal, @Query() q: TransactionQuery) { return this.s.overview(u.id, q); }
}
@Module({ imports: [FinanceModule, PlanningModule], controllers: [ReportsController], providers: [ReportsService] })
export class ReportsModule {}
