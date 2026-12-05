import { Field, ID, ObjectType } from '@nestjs/graphql';
import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { Comment } from '../../comment/entities/comment.entity';
import { User } from '../../user/entities/user.entity';
import { ReactionType } from '../enums/reaction-type.enum';

/** Un usuario tiene como máximo una reacción por comentario: reaccionar de nuevo cambia el tipo. */
@ObjectType({ description: 'Reacción de un usuario a un comentario' })
@Entity()
@Unique(['user', 'comment'])
export class Reaction {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field(() => ReactionType)
  @Column({ type: 'text' })
  type: ReactionType;

  @Field(() => User)
  @ManyToOne(() => User, { nullable: false, onDelete: 'CASCADE' })
  user: User;

  @ManyToOne(() => Comment, (comment) => comment.reactions, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  comment: Comment;

  @Field()
  @CreateDateColumn()
  createdAt: Date;
}
