import {
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Logger,
  Post,
  UnauthorizedException,
  ServiceUnavailableException,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { GitHubWebhookPayloadDto } from './dto/github-webhook-payload.dto';
import { GithubBountyService } from './github-bounty.service';
import { verifyWebhookSignature } from '../webhooks/utils/signature';

@ApiTags('GitHub App')
@Controller('github-app')
@Throttle({ default: { limit: 60, ttl: 60000 } })
export class GithubAppController {
  private readonly logger = new Logger(GithubAppController.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly githubBountyService: GithubBountyService,
  ) {}

  /**
   * GitHub App webhook endpoint for `issues` and `issue_comment` events.
   * Merged `pull_request` events are handled by the escrow release flow.
   */
  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  @UsePipes(new ValidationPipe({ transform: true }))
  @ApiOperation({ summary: 'Receive GitHub App webhook events' })
  @ApiBody({ type: GitHubWebhookPayloadDto })
  @ApiResponse({ status: 200, description: 'Webhook processed' })
  @ApiResponse({ status: 401, description: 'Missing or invalid signature' })
  async handleWebhook(
    @Body() payload: GitHubWebhookPayloadDto,
    @Headers('x-github-event') eventType: string,
    @Headers('x-github-delivery') deliveryId: string,
    @Headers('x-hub-signature-256') signature: string,
  ): Promise<Record<string, unknown>> {
    const secret =
      this.configService.get<string>('GITHUB_APP_WEBHOOK_SECRET') ||
      this.configService.get<string>('GITHUB_WEBHOOK_SECRET');

    if (!secret) {
      throw new ServiceUnavailableException(
        'GitHub App webhook secret is not configured',
      );
    }

    if (!signature || !eventType || !deliveryId) {
      throw new UnauthorizedException(
        'Missing GitHub webhook signature or event headers',
      );
    }

    if (!verifyWebhookSignature(payload, signature, secret, 'github')) {
      this.logger.warn(`Rejected GitHub delivery ${deliveryId}: bad signature`);
      throw new UnauthorizedException('Invalid GitHub webhook signature');
    }

    const result = await this.githubBountyService.processWebhook(
      eventType,
      deliveryId,
      payload,
    );

    return { success: true, deliveryId, ...result };
  }
}
