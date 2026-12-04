import { Module } from '@nestjs/common';
import { FinanceModule } from '../finance/finance.module';
import { GroupsService } from './groups.service';
import { GroupsController, SettlementsController } from './groups.controller';
@Module({ imports: [FinanceModule], controllers: [GroupsController, SettlementsController], providers: [GroupsService], exports: [GroupsService] })
export class GroupsModule {}
