import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClubService } from './club.service';
import { ClubResolver } from './club.resolver';
import { Club } from './entities/club.entity';
import { UserModule } from '../user/user.module';

@Module({
  imports: [TypeOrmModule.forFeature([Club]), UserModule],
  providers: [ClubService, ClubResolver],
  exports: [ClubService],
})
export class ClubModule {}
