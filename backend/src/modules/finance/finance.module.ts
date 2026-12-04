import { Module } from '@nestjs/common';
import { FinanceService } from './finance.service';
import { AccountsController, CategoriesController, TransactionsController } from './finance.controller';
@Module({ controllers: [AccountsController, CategoriesController, TransactionsController], providers: [FinanceService], exports: [FinanceService] })
export class FinanceModule {}
