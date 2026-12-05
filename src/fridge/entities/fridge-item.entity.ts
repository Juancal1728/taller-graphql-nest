import { Field, ID, ObjectType } from '@nestjs/graphql';
import {
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  Column,
} from 'typeorm';
import { Ingredient } from '../../catalog/entities/ingredient.entity';
import { User } from '../../user/entities/user.entity';

/** Nevera virtual: un ingrediente que el usuario tiene disponible (sin cantidades). */
@ObjectType({ description: 'Ingrediente en la nevera del usuario' })
@Entity('fridge_items')
@Unique(['userId', 'ingredientId'])
export class FridgeItem {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @ManyToOne(() => User, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column()
  ingredientId: string;

  @Field(() => Ingredient)
  @ManyToOne(() => Ingredient, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'ingredientId' })
  ingredient: Ingredient;
}
