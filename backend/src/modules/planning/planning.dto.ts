import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsString, MaxLength, IsOptional, IsUUID, IsDateString, Matches, IsArray, ArrayMinSize, ArrayMaxSize, IsNumber, Min, Max, IsBoolean, IsIn, IsInt } from 'class-validator';
export class BudgetDto {
  @ApiProperty() @IsString() @MaxLength(100) name: string;
  @ApiProperty() @IsString() @MaxLength(19) amount: string;
  @ApiProperty() @IsDateString({ strict: true }) @Matches(/^\d{4}-\d{2}-\d{2}$/) startDate: string;
  @ApiProperty() @IsDateString({ strict: true }) @Matches(/^\d{4}-\d{2}-\d{2}$/) endDate: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() categoryId?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() groupId?: string;
  @ApiPropertyOptional({ default: [50, 80, 100, 120] }) @IsOptional() @IsArray() @ArrayMinSize(1) @ArrayMaxSize(10) @IsNumber({}, { each: true }) @Min(1, { each: true }) @Max(1000, { each: true }) thresholds?: number[];
}
export class BudgetPatchDto extends PartialType(BudgetDto) { @ApiPropertyOptional() @IsOptional() @IsBoolean() active?: boolean; }
export class GoalDto {
  @ApiProperty() @IsString() @MaxLength(100) name: string;
  @ApiProperty() @IsString() @MaxLength(19) targetAmount: string;
  @ApiProperty() @IsDateString({ strict: true }) @Matches(/^\d{4}-\d{2}-\d{2}$/) targetDate: string;
  @ApiPropertyOptional() @IsOptional() @IsIn(['LOW', 'MEDIUM', 'HIGH']) priority?: string;
}
export class GoalPatchDto extends PartialType(GoalDto) {}
export class ContributionDto {
  @ApiProperty() @IsUUID() accountId: string;
  @ApiProperty() @IsString() @MaxLength(19) amount: string;
  @ApiProperty({ enum: ['DEPOSIT', 'WITHDRAW'] }) @IsIn(['DEPOSIT', 'WITHDRAW']) type: 'DEPOSIT' | 'WITHDRAW';
}
export class RecurringDto {
  @ApiProperty() @IsUUID() accountId: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() categoryId?: string;
  @ApiProperty() @IsString() @MaxLength(19) amount: string;
  @ApiProperty() @IsString() @MaxLength(500) description: string;
  @ApiProperty({ enum: ['INCOME', 'EXPENSE'] }) @IsIn(['INCOME', 'EXPENSE']) type: 'INCOME' | 'EXPENSE';
  @ApiProperty() @IsDateString({ strict: true }) @Matches(/^\d{4}-\d{2}-\d{2}$/) startDate: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString({ strict: true }) @Matches(/^\d{4}-\d{2}-\d{2}$/) endDate?: string;
  @ApiProperty({ enum: ['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'] }) @IsIn(['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY']) frequency: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) @Max(365) interval?: number;
}
export class RecurringPatchDto { @ApiProperty() @IsBoolean() active: boolean; }
export class AlertPatchDto {
  @ApiProperty({ enum: ['ACKNOWLEDGED', 'INVESTIGATING', 'RESOLVED', 'IGNORED'] }) @IsIn(['ACKNOWLEDGED', 'INVESTIGATING', 'RESOLVED', 'IGNORED']) status: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(1000) note?: string;
}
