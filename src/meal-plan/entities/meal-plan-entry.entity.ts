import { Field, ID, Int, ObjectType } from '@nestjs/graphql';
import {
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Recipe } from '../../catalog/entities/recipe.entity';
import { MealType } from '../enums/meal-type.enum';
import { MealPlan } from './meal-plan.entity';

@ObjectType({
  description: 'Una comida del plan: receta asignada a un día y una franja',
})
@Entity('meal_plan_entries')
@Check('"dayOfWeek" BETWEEN 1 AND 7')
export class MealPlanEntry {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  mealPlanId: string;

  // Al borrar el plan se borran sus entradas
  @ManyToOne(() => MealPlan, (plan) => plan.entries, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'mealPlanId' })
  mealPlan: MealPlan;

  @Column()
  recipeId: string;

  // No se puede borrar una receta que esté asignada en algún plan
  @Field(() => Recipe)
  @ManyToOne(() => Recipe, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'recipeId' })
  recipe: Recipe;

  // 1 = lunes ... 7 = domingo
  @Field(() => Int)
  @Column({ type: 'smallint' })
  dayOfWeek: number;

  @Field(() => MealType)
  @Column({ type: 'enum', enum: MealType })
  mealType: MealType;
}
