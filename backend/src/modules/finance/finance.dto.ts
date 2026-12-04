import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsString, IsIn, IsOptional, IsUUID, MaxLength, IsBoolean, Matches, IsArray, ArrayMaxSize, IsDateString, IsHexColor } from 'class-validator';
import { DateQuery } from '../../common/http';
export class AccountDto {
  @ApiProperty() @IsString() @MaxLength(100) name: string;
  @ApiProperty({ enum: ['CASH', 'BANK', 'EWALLET', 'SAVINGS', 'CREDIT_CARD'] }) @IsIn(['CASH', 'BANK', 'EWALLET', 'SAVINGS', 'CREDIT_CARD']) type: string;
  @ApiProperty({ example: '1000000' }) @IsString() @MaxLength(19) initialBalance: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() overdraft?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsHexColor() color?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(500) description?: string;
}
export class AccountPatchDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) name?: string;
  @ApiPropertyOptional() @IsOptional() @IsIn(['ACTIVE', 'HIDDEN', 'CLOSED']) status?: string;
  @ApiPropertyOptional() @IsOptional() @IsHexColor() color?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(500) description?: string;
}
export class CategoryDto {
  @ApiProperty() @IsString() @MaxLength(100) name: string;
  @ApiProperty({ enum: ['INCOME', 'EXPENSE'] }) @IsIn(['INCOME', 'EXPENSE']) type: 'INCOME' | 'EXPENSE';
  @ApiPropertyOptional() @IsOptional() @IsUUID() parentId?: string;
  @ApiPropertyOptional() @IsOptional() @IsHexColor() color?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(40) icon?: string;
}
export class CategoryPatchDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) name?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() active?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsHexColor() color?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(40) icon?: string;
}
export class TransactionDto {
  @ApiProperty() @IsUUID() accountId: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() destinationId?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() categoryId?: string;
  @ApiProperty({ enum: ['INCOME', 'EXPENSE', 'TRANSFER'] }) @IsIn(['INCOME', 'EXPENSE', 'TRANSFER']) type: 'INCOME' | 'EXPENSE' | 'TRANSFER';
  @ApiProperty({ example: '150000' }) @IsString() @MaxLength(19) amount: string;
  @ApiProperty({ example: '2026-12-02' }) @IsDateString({ strict: true }) @Matches(/^\d{4}-\d{2}-\d{2}$/) date: string;
  @ApiProperty() @IsString() @MaxLength(500) description: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(150) merchant?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) location?: string;
  @ApiPropertyOptional() @IsOptional() @IsIn(['CASH', 'BANK', 'CARD', 'EWALLET', 'OTHER']) paymentMethod?: string;
  @ApiPropertyOptional() @IsOptional() @IsArray() @ArrayMaxSize(10) @IsString({ each: true }) @MaxLength(30, { each: true }) tags?: string[];
  @ApiPropertyOptional() @IsOptional() @IsUUID() receiptId?: string;
}
export class TransactionPatchDto extends PartialType(TransactionDto) {}
export class RefundDto {
  @ApiProperty() @IsString() @MaxLength(19) amount: string;
  @ApiProperty() @IsDateString({ strict: true }) @Matches(/^\d{4}-\d{2}-\d{2}$/) date: string;
  @ApiProperty() @IsString() @MaxLength(500) description: string;
}
export class TransactionQuery extends DateQuery {
  @ApiPropertyOptional() @IsOptional() @IsIn(['INCOME', 'EXPENSE', 'TRANSFER', 'REFUND']) type?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() accountId?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() categoryId?: string;
  @ApiPropertyOptional() @IsOptional() @Matches(/^\d{1,16}(\.\d{1,2})?$/) minAmount?: string;
  @ApiPropertyOptional() @IsOptional() @Matches(/^\d{1,16}(\.\d{1,2})?$/) maxAmount?: string;
}
