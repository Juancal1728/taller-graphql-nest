import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Comment } from './entities/comment.entity';
import { CommentService } from './comment.service';
import { CommentResolver } from './comment.resolver';
import { ClubModule } from '../club/club.module';

@Module({
  imports: [TypeOrmModule.forFeature([Comment]), ClubModule],
  providers: [CommentService, CommentResolver],
})
export class CommentModule {}
