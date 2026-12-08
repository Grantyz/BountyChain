import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { IdentityModule } from '../identity/identity.module';
import { ClaimableRewardsService } from './claimable-rewards.service';
import { ClaimsController } from './claims.controller';
import { ClaimableReward } from './entities/claimable-reward.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ClaimableReward]), IdentityModule],
  controllers: [ClaimsController],
  providers: [ClaimableRewardsService],
  exports: [ClaimableRewardsService],
})
export class ClaimsModule {}
