import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class GithubChallengeRequestDto {
  @ApiProperty({
    description: 'Short-lived proof returned by the GitHub OAuth callback',
  })
  @IsString()
  @IsNotEmpty()
  githubProof: string;

  @ApiProperty({
    description: 'Stellar public key that will own the link',
    example: 'GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(56)
  @MaxLength(56)
  stellarAddress: string;
}

export class GithubLinkRequestDto extends GithubChallengeRequestDto {
  @ApiProperty({
    description:
      'SEP-10 challenge transaction returned by the challenge endpoint, signed by the Stellar wallet',
  })
  @IsString()
  @IsNotEmpty()
  challenge: string;
}

export class GithubLinkResponseDto {
  @ApiProperty()
  githubId: string;

  @ApiPropertyOptional({ nullable: true })
  githubUsername: string | null;

  @ApiProperty()
  stellarAddress: string;

  @ApiProperty()
  verifiedAt: Date;
}

export class GithubChallengeResponseDto {
  @ApiProperty({
    description: 'Base64-encoded SEP-10 challenge transaction',
  })
  challenge: string;

  @ApiProperty({ description: 'Network passphrase the wallet must sign for' })
  networkPassphrase: string;

  @ApiProperty({ description: 'When the challenge can no longer be used' })
  expiresAt: Date;
}

export class GithubOAuthProfileDto {
  githubId: string;
  username?: string;
  email?: string;
  avatarUrl?: string;
}

export class GithubLinkQueryDto {
  @ApiPropertyOptional({
    description: 'GitHub numeric user id to look up',
  })
  @IsOptional()
  @IsString()
  githubId?: string;
}
