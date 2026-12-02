import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GithubAppController } from './github-app.controller';
import { GithubBountyService } from './github-bounty.service';
import { GithubApiService } from './github-api.service';
import { GithubBounty } from './entities/github-bounty.entity';
import { GithubWebhookDelivery } from './entities/github-webhook-delivery.entity';

@Module({
  imports: [TypeOrmModule.forFeature([GithubBounty, GithubWebhookDelivery])],
  controllers: [GithubAppController],
  providers: [GithubBountyService, GithubApiService],
  exports: [GithubBountyService],
})
export class GithubAppModule {}
