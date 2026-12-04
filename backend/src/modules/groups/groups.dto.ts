import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsString, MaxLength, IsOptional, IsBoolean, IsUUID, IsEmail, IsArray, ValidateNested, ArrayMinSize, ArrayMaxSize, IsIn, IsDateString, Matches } from 'class-validator';
import { Type } from 'class-transformer';
export class GroupDto {
  @ApiProperty() @IsString() @MaxLength(100) name: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(500) description?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() approvalRequired?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(19) spendingLimit?: string;
}
export class GroupPatchDto extends PartialType(GroupDto) { @ApiPropertyOptional() @IsOptional() @IsBoolean() closed?: boolean; }
export class InviteDto { @ApiProperty() @IsEmail() @MaxLength(190) email: string; }
export class InvitationAcceptDto { @ApiProperty() @IsString() @MaxLength(100) token: string; @ApiProperty() @IsBoolean() accept: boolean; }
export class MemberDto { @ApiProperty({ enum: ['ADMIN', 'MEMBER'] }) @IsIn(['ADMIN', 'MEMBER']) role: 'ADMIN' | 'MEMBER'; }
export class OwnerDto { @ApiProperty() @IsUUID() userId: string; }
export class SplitDto { @ApiProperty() @IsUUID() userId: string; @ApiPropertyOptional() @IsOptional() @Matches(/^\d{1,16}(\.\d{1,4})?$/) value?: string; }
export class GroupExpenseDto {
  @ApiProperty() @IsUUID() payerId: string;
  @ApiProperty() @IsString() @MaxLength(19) amount: string;
  @ApiProperty() @IsString() @MaxLength(500) description: string;
  @ApiProperty() @IsDateString({ strict: true }) @Matches(/^\d{4}-\d{2}-\d{2}$/) date: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() categoryId?: string;
  @ApiProperty({ enum: ['EQUAL', 'PERCENTAGE', 'EXACT', 'SHARES'] }) @IsIn(['EQUAL', 'PERCENTAGE', 'EXACT', 'SHARES']) method: string;
  @ApiProperty({ type: [SplitDto] }) @IsArray() @ArrayMinSize(1) @ArrayMaxSize(100) @ValidateNested({ each: true }) @Type(() => SplitDto) splits: SplitDto[];
}
export class SettlementDto { @ApiProperty() @IsUUID() debtId: string; @ApiProperty() @IsString() @MaxLength(19) amount: string; @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(500) note?: string; }
export class SettlementPatchDto { @ApiProperty({ enum: ['CONFIRMED', 'DISPUTED', 'RESOLVED'] }) @IsIn(['CONFIRMED', 'DISPUTED', 'RESOLVED']) status: string; @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(500) note?: string; }
