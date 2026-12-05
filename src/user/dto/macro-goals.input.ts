import { Field, InputType, Int } from '@nestjs/graphql';
import { IsInt, Max, Min } from 'class-validator';

/** Metas diarias completas: las cuatro son obligatorias para poder armar el plan. */
@InputType()
export class MacroGoalsInput {
  @Field(() => Int, { description: 'kcal por día' })
  @IsInt()
  @Min(500)
  @Max(10000)
  dailyCalories: number;

  @Field(() => Int, { description: 'g de proteína por día' })
  @IsInt()
  @Min(0)
  @Max(1000)
  dailyProtein: number;

  @Field(() => Int, { description: 'g de carbohidratos por día' })
  @IsInt()
  @Min(0)
  @Max(1000)
  dailyCarbs: number;

  @Field(() => Int, { description: 'g de grasas por día' })
  @IsInt()
  @Min(0)
  @Max(1000)
  dailyFat: number;
}
