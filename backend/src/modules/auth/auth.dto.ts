import { IsEmail, IsString, MinLength, MaxLength, IsOptional, IsBoolean, IsInt, Min, Max, ValidateNested, IsUUID } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
export class LoginDto {
  @ApiProperty() @IsEmail() @MaxLength(190) email: string;
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(72) password: string;
}
export class RegisterDto extends LoginDto {
  @ApiProperty() @IsString() @MinLength(2) @MaxLength(100) name: string;
  @ApiProperty() @IsString() @MinLength(12) @MaxLength(72) declare password: string;
}
export class RefreshDto { @ApiProperty() @IsString() @MaxLength(2000) refreshToken: string; }
export class EmailDto { @ApiProperty() @IsEmail() @MaxLength(190) email: string; }
export class TokenDto { @ApiProperty() @IsString() @MinLength(32) @MaxLength(200) token: string; }
export class ResetDto extends TokenDto { @ApiProperty() @IsString() @MinLength(12) @MaxLength(72) password: string; }
export class ChangePasswordDto {
  @ApiProperty() @IsString() @MaxLength(72) currentPassword: string;
  @ApiProperty() @IsString() @MinLength(12) @MaxLength(72) password: string;
}
export class PreferencesDto {
  @ApiProperty() @IsBoolean() email: boolean;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(23) quietStart?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(23) quietEnd?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(18) largeTransaction?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(18) lowBalance?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() shareAlertsWithAdmin?: boolean;
}
export class ProfileDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MinLength(2) @MaxLength(100) name?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() avatarId?: string;
  @ApiPropertyOptional({ type: PreferencesDto }) @IsOptional() @ValidateNested() @Type(() => PreferencesDto) preferences?: PreferencesDto;
}
