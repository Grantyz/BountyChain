import {
  IsString,
  IsOptional,
  IsEnum,
  MaxLength,
  IsUrl,
  Matches,
  ValidateNested,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PrivacyLevel } from '../entities/user.entity';

export class SocialLinksDto {
  @ApiPropertyOptional({ description: 'Twitter handle', example: '@alice' })
  @IsOptional()
  @IsString()
  twitter?: string;

  @ApiPropertyOptional({ description: 'GitHub username', example: 'alice' })
  @IsOptional()
  @IsString()
  github?: string;

  @ApiPropertyOptional({ description: 'Discord handle', example: 'alice#1234' })
  @IsOptional()
  @IsString()
  discord?: string;

  @ApiPropertyOptional({
    description: 'Website URL',
    example: 'https://alice.dev',
  })
  @IsOptional()
  @IsUrl()
  website?: string;
}

export class UpdateProfileDto {
  @ApiPropertyOptional({
    description:
      'Preferred payout asset: XLM, an asset code such as USDC, or CODE:ISSUER for an explicitly issued asset',
    example: 'USDC',
    maxLength: 69,
  })
  @IsOptional()
  @IsString()
  @MaxLength(69)
  @Matches(/^(XLM|[A-Z0-9]{1,12}(:G[A-Z0-9]{55})?)$/, {
    message:
      'preferredPayoutAsset must be XLM, an asset code (e.g. USDC), or CODE:ISSUER',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  preferredPayoutAsset?: string;

  @ApiPropertyOptional({
    description: 'Short user biography',
    example: 'Builder and blockchain enthusiast',
    maxLength: 500,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  bio?: string;

  @ApiPropertyOptional({
    description: 'Avatar image URL',
    example: 'https://example.com/avatar.png',
  })
  @IsOptional()
  @IsUrl()
  avatarUrl?: string;

  @ApiPropertyOptional({
    description: 'Profile privacy level',
    enum: PrivacyLevel,
  })
  @IsOptional()
  @IsEnum(PrivacyLevel)
  privacyLevel?: PrivacyLevel;

  @ApiPropertyOptional({ type: SocialLinksDto, description: 'Social links' })
  @IsOptional()
  @ValidateNested()
  @Type(() => SocialLinksDto)
  socialLinks?: SocialLinksDto;
}
