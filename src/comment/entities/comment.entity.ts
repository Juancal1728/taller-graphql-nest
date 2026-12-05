import { Field, ID, ObjectType } from '@nestjs/graphql';
import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Club } from '../../club/entities/club.entity';
import { Reaction } from '../../reaction/entities/reaction.entity';
import { User } from '../../user/entities/user.entity';

@ObjectType({ description: 'Comentario de un usuario sobre un proyecto' })
@Entity()
export class Comment {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field()
  @Column({ type: 'text' })
  content: string;

  @Field(() => User)
  @ManyToOne(() => User, { nullable: false, onDelete: 'CASCADE' })
  author: User;

  @Field(() => Club)
  @ManyToOne(() => Club, { nullable: false, onDelete: 'CASCADE' })
  club: Club;

  @Field()
  @CreateDateColumn()
  createdAt: Date;

  /** Se expone en GraphQL con un ResolveField (en el módulo reaction), no como columna. */
  @OneToMany(() => Reaction, (reaction) => reaction.comment)
  reactions?: Reaction[];
}
