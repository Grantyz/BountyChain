import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Min,
} from 'class-validator';

export class CreateClaimableRewardDto {
  @ApiProperty({
    description: 'GitHub numeric user id of the contributor',
    example: '583231',
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^\d+$/, { message: 'githubId must be a GitHub numeric user id' })
  githubId: string;

  @ApiProperty({ example: 25, minimum: 0.0000001 })
  @IsNumber()
  @Min(0.0000001)
  amount: number;

  @ApiPropertyOptional({ example: 'XLM', default: 'XLM' })
  @IsOptional()
  @IsString()
  asset?: string;
}
