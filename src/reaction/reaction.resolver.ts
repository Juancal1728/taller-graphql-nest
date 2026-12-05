import { ParseUUIDPipe } from '@nestjs/common';
import {
  Args,
  ID,
  Mutation,
  Parent,
  ResolveField,
  Resolver,
} from '@nestjs/graphql';
import { Comment } from '../comment/entities/comment.entity';
import { Auth } from '../user/decorators/auth.decorator';
import { GetUser } from '../user/decorators/get-user.decorator';
import { User } from '../user/entities/user.entity';
import { Reaction } from './entities/reaction.entity';
import { ReactionType } from './enums/reaction-type.enum';
import { ReactionService } from './reaction.service';

@Resolver(() => Comment)
export class ReactionResolver {
  constructor(private readonly reactionService: ReactionService) {}

  @Mutation(() => Reaction, {
    name: 'reactToComment',
    description:
      'Crea o cambia la reacción del usuario autenticado en un comentario.',
  })
  @Auth()
  reactToComment(
    @Args('commentId', { type: () => ID }, ParseUUIDPipe) commentId: string,
    @Args('type', { type: () => ReactionType }) type: ReactionType,
    @GetUser() user: User,
  ) {
    return this.reactionService.react(commentId, type, user);
  }

  @Mutation(() => Boolean, {
    name: 'removeReaction',
    description: 'Quita la reacción del usuario autenticado en un comentario.',
  })
  @Auth()
  removeReaction(
    @Args('commentId', { type: () => ID }, ParseUUIDPipe) commentId: string,
    @GetUser() user: User,
  ) {
    return this.reactionService.remove(commentId, user);
  }

  @ResolveField(() => [Reaction], {
    name: 'reactions',
    description: 'Reacciones del comentario, de la más vieja a la más nueva.',
  })
  reactions(@Parent() comment: Comment) {
    return this.reactionService.findByComment(comment.id);
  }
}
