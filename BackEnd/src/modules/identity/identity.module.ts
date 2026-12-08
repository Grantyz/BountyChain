import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { GithubStrategy } from '../auth/strategies/github.strategy';
import { UsersModule } from '../users/users.module';
import { GithubWalletLink } from './entities/github-wallet-link.entity';
import { GithubLinkController } from './github-link.controller';
import { GithubLinkService } from './github-link.service';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt', session: false }),
    TypeOrmModule.forFeature([GithubWalletLink]),
    AuthModule,
    UsersModule,
  ],
  controllers: [GithubLinkController],
  providers: [GithubLinkService, GithubStrategy],
  exports: [GithubLinkService],
})
export class IdentityModule {}
