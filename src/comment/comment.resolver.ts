import { ParseUUIDPipe } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { Auth } from '../user/decorators/auth.decorator';
import { GetUser } from '../user/decorators/get-user.decorator';
import { User } from '../user/entities/user.entity';
import { CreateCommentInput } from './dto/create-comment.input';
import { UpdateCommentInput } from './dto/update-comment.input';
import { Comment } from './entities/comment.entity';
import { CommentService } from './comment.service';

@Resolver('Comment')
export class CommentResolver {
  constructor(private readonly commentService: CommentService) {}

  @Query(() => [Comment], {
    name: 'commentsByClub',
    description: 'Del más nuevo al más viejo.',
  })
  @Auth()
  commentsByClub(
    @Args('clubId', { type: () => ID }, ParseUUIDPipe) clubId: string,
  ) {
    return this.commentService.findByClub(clubId);
  }

  @Mutation(() => Comment, { name: 'addComment' })
  @Auth()
  addComment(
    @Args('createCommentInput') createCommentInput: CreateCommentInput,
    @GetUser() user: User,
  ) {
    return this.commentService.create(createCommentInput, user);
  }

  @Mutation(() => Comment, {
    name: 'updateComment',
    description: 'Autor o administrador.',
  })
  @Auth()
  updateComment(
    @Args('id', { type: () => ID }, ParseUUIDPipe) id: string,
    @Args('updateCommentInput') updateCommentInput: UpdateCommentInput,
    @GetUser() user: User,
  ) {
    return this.commentService.update(id, updateCommentInput, user);
  }

  @Mutation(() => Boolean, {
    name: 'deleteComment',
    description: 'Autor o administrador.',
  })
  @Auth()
  deleteComment(
    @Args('id', { type: () => ID }, ParseUUIDPipe) id: string,
    @GetUser() user: User,
  ) {
    return this.commentService.remove(id, user);
  }
}
