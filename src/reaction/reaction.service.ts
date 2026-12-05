import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Comment } from '../comment/entities/comment.entity';
import { User } from '../user/entities/user.entity';
import { Reaction } from './entities/reaction.entity';
import { ReactionType } from './enums/reaction-type.enum';

@Injectable()
export class ReactionService {
  constructor(
    @InjectRepository(Reaction)
    private readonly reactionRepository: Repository<Reaction>,
    @InjectRepository(Comment)
    private readonly commentRepository: Repository<Comment>,
  ) {}

  /** Crea la reacción del usuario o, si ya tenía una, cambia su tipo. */
  async react(
    commentId: string,
    type: ReactionType,
    user: User,
  ): Promise<Reaction> {
    await this.assertCommentExists(commentId);

    const existing = await this.reactionRepository.findOne({
      where: { comment: { id: commentId }, user: { id: user.id } },
      relations: { user: true },
    });
    if (existing) {
      return this.reactionRepository.save({ ...existing, type });
    }

    const reaction = this.reactionRepository.create({
      type,
      user,
      comment: { id: commentId },
    });
    return this.reactionRepository.save(reaction);
  }

  async remove(commentId: string, user: User): Promise<boolean> {
    const reaction = await this.reactionRepository.findOne({
      where: { comment: { id: commentId }, user: { id: user.id } },
    });
    if (!reaction)
      throw new NotFoundException('No tienes una reacción en este comentario');

    await this.reactionRepository.delete({ id: reaction.id });
    return true;
  }

  findByComment(commentId: string): Promise<Reaction[]> {
    return this.reactionRepository.find({
      where: { comment: { id: commentId } },
      relations: { user: true },
      order: { createdAt: 'ASC' },
    });
  }

  private async assertCommentExists(commentId: string): Promise<void> {
    const exists = await this.commentRepository.existsBy({ id: commentId });
    if (!exists) throw new NotFoundException(`Comment ${commentId} not found`);
  }
}
