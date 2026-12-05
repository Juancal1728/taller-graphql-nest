import { Field, ID, ObjectType } from '@nestjs/graphql';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { User } from '../../user/entities/user.entity';
import { MealPlanEntry } from './meal-plan-entry.entity';

/** Plan de comidas de una semana. Cada usuario tiene como máximo uno por semana. */
@ObjectType({ description: 'Plan semanal de comidas' })
@Entity('meal_plans')
@Unique(['userId', 'weekStartDate'])
export class MealPlan {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @ManyToOne(() => User, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  // Primer día de la semana (lunes), formato YYYY-MM-DD, en hora de Colombia
  @Field({ description: 'Lunes de la semana (YYYY-MM-DD)' })
  @Column({ type: 'date' })
  weekStartDate: string;

  @Field(() => [MealPlanEntry])
  @OneToMany(() => MealPlanEntry, (entry) => entry.mealPlan)
  entries?: MealPlanEntry[];

  @Field()
  @CreateDateColumn()
  createdAt: Date;
}
