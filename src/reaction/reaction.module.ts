import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Comment } from '../comment/entities/comment.entity';
import { UserModule } from '../user/user.module';
import { Reaction } from './entities/reaction.entity';
import { ReactionResolver } from './reaction.resolver';
import { ReactionService } from './reaction.service';

@Module({
  imports: [TypeOrmModule.forFeature([Reaction, Comment]), UserModule],
  providers: [ReactionService, ReactionResolver],
})
export class ReactionModule {}
