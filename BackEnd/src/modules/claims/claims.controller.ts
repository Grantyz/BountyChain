import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Role } from '../../common/enums/role.enum';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { AuthUser } from '../auth/auth.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ClaimableRewardsService } from './claimable-rewards.service';
import { CreateClaimableRewardDto } from './dto/create-claimable-reward.dto';

@ApiTags('Claims')
@ApiBearerAuth()
@Controller('claims')
@UseGuards(JwtAuthGuard)
export class ClaimsController {
  constructor(private readonly rewards: ClaimableRewardsService) {}

  @Get('mine')
  @ApiOperation({
    summary: 'Pending claimable rewards for the linked GitHub account',
  })
  @ApiResponse({ status: 200, description: 'Pending rewards' })
  @ApiResponse({ status: 403, description: 'No verified GitHub link' })
  findMine(@CurrentUser() user: AuthUser) {
    return this.rewards.findForAddress(user.stellarAddress);
  }

  @Post('claim')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Claim pending rewards for the linked GitHub account',
  })
  @ApiResponse({ status: 200, description: 'Claimed and skipped rewards' })
  @ApiResponse({ status: 403, description: 'No verified GitHub link' })
  claim(@CurrentUser() user: AuthUser) {
    return this.rewards.claimForAddress(user.stellarAddress);
  }

  @Post('admin')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({
    summary: 'Escrow a reward for a GitHub contributor without a wallet',
  })
  @ApiResponse({ status: 201, description: 'Claimable reward created' })
  create(@Body() dto: CreateClaimableRewardDto) {
    return this.rewards.createReward(dto);
  }

  @Post('admin/reclaim')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Return expired unclaimed rewards to the funder',
  })
  @ApiResponse({ status: 200, description: 'Number of rewards reclaimed' })
  reclaim() {
    return this.rewards.reclaimExpired().then((reclaimed) => ({ reclaimed }));
  }
}
