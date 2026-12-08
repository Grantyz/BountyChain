import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthGuard } from '@nestjs/passport';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { AuthUser } from '../auth/auth.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import {
  GithubChallengeRequestDto,
  GithubChallengeResponseDto,
  GithubLinkRequestDto,
  GithubLinkResponseDto,
  GithubOAuthProfileDto,
} from './dto/github-link.dto';
import { GithubLinkService } from './github-link.service';

interface GithubRequest extends Request {
  user?: GithubOAuthProfileDto;
}

@ApiTags('identity')
@Controller('identity/github')
export class GithubLinkController {
  constructor(
    private readonly githubLinkService: GithubLinkService,
    private readonly configService: ConfigService,
  ) {}

  @Get()
  @UseGuards(AuthGuard('github'))
  @ApiOperation({ summary: 'Start the GitHub OAuth linking flow' })
  githubAuth(): void {
    // Passport redirects to GitHub before this handler runs.
  }

  /**
   * GitHub redirects here after the user authorises the app. The verified
   * profile is converted into a short-lived proof and handed back to the
   * frontend, which still has to prove wallet ownership with SEP-10.
   */
  @Get('callback')
  @UseGuards(AuthGuard('github'))
  @ApiOperation({ summary: 'GitHub OAuth callback' })
  callback(@Req() req: GithubRequest, @Res() res: Response): void {
    const profile = req.user;
    if (!profile?.githubId) {
      res.redirect(this.redirectUrl({ error: 'github_profile_missing' }));
      return;
    }

    const githubProof = this.githubLinkService.issueGithubProof(profile);
    res.redirect(
      this.redirectUrl({
        githubProof,
      }),
    );
  }

  @Post('challenge')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Build a SEP-10 challenge bound to a GitHub OAuth proof',
  })
  @ApiResponse({ status: 200, type: GithubChallengeResponseDto })
  challenge(
    @Body() dto: GithubChallengeRequestDto,
  ): GithubChallengeResponseDto {
    return this.githubLinkService.buildChallenge(dto);
  }

  @Post('link')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Verify a signed SEP-10 challenge and store the GitHub link',
  })
  @ApiResponse({ status: 200, type: GithubLinkResponseDto })
  link(@Body() dto: GithubLinkRequestDto): Promise<GithubLinkResponseDto> {
    return this.githubLinkService.verifyAndLink(dto);
  }

  @Get('link/:address')
  @ApiOperation({ summary: 'Read the verified GitHub link for an address' })
  @ApiResponse({ status: 200, type: GithubLinkResponseDto })
  async findByAddress(
    @Param('address') address: string,
  ): Promise<GithubLinkResponseDto> {
    const link = await this.githubLinkService.findForAddress(address);
    if (!link) {
      throw new NotFoundException('No GitHub link for this Stellar address');
    }
    return link;
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Read the verified GitHub link for the caller' })
  async findMine(
    @CurrentUser() user: AuthUser,
  ): Promise<GithubLinkResponseDto> {
    const link = await this.githubLinkService.findForAddress(
      user.stellarAddress,
    );
    if (!link) {
      throw new NotFoundException('No GitHub link for this Stellar address');
    }
    return link;
  }

  private redirectUrl(params: Record<string, string>): string {
    const base = this.configService.get<string>(
      'GITHUB_LINK_REDIRECT_URL',
      'http://localhost:3000/settings/github',
    );
    const url = new URL(base);
    Object.entries(params).forEach(([key, value]) =>
      url.searchParams.set(key, value),
    );
    return url.toString();
  }
}
