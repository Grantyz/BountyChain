import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GitHubAppService } from './github-app.service';
import { GitHubAppController } from './github-app.controller';
import { GitHubBounty } from './entities/github-bounty.entity';

@Module({
  imports: [TypeOrmModule.forFeature([GitHubBounty])],
  providers: [GitHubAppService],
  controllers: [GitHubAppController],
  exports: [GitHubAppService],
})
export class GitHubAppModule {}
