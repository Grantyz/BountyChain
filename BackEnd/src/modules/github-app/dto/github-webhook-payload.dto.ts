import { IsObject, IsOptional, IsString } from 'class-validator';

/**
 * Permissive DTO for GitHub webhook payloads.
 *
 * GitHub sends a different shape per event and adds fields over time, so the
 * webhook ValidationPipe validates the envelope fields the app relies on while
 * preserving the rest of the payload for the event handlers.
 */
export class GitHubWebhookPayloadDto {
  @IsOptional()
  @IsString()
  action?: string;

  @IsOptional()
  @IsObject()
  issue?: Record<string, any>;

  @IsOptional()
  @IsObject()
  comment?: Record<string, any>;

  @IsOptional()
  @IsObject()
  pull_request?: Record<string, any>;

  @IsOptional()
  @IsObject()
  repository?: Record<string, any>;

  @IsOptional()
  @IsObject()
  label?: Record<string, any>;

  @IsOptional()
  @IsObject()
  sender?: Record<string, any>;
}
