import { Module } from '@nestjs/common';
import { FinanceModule } from '../finance/finance.module';
import { PlanningService } from './planning.service';
import { AlertsController, BudgetsController, GoalsController, RecurringController } from './planning.controller';
@Module({ imports: [FinanceModule], controllers: [AlertsController, BudgetsController, GoalsController, RecurringController], providers: [PlanningService], exports: [PlanningService] })
export class PlanningModule {}
