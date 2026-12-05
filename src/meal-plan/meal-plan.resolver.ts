import { Mutation, Query, Resolver } from '@nestjs/graphql';
import { Auth } from '../user/decorators/auth.decorator';
import { GetUser } from '../user/decorators/get-user.decorator';
import { User } from '../user/entities/user.entity';
import { MealPlan } from './entities/meal-plan.entity';
import { MealPlanService } from './meal-plan.service';
import { ShoppingItem } from './types/shopping-item.type';

@Resolver()
export class MealPlanResolver {
  constructor(private readonly mealPlanService: MealPlanService) {}

  @Mutation(() => MealPlan, {
    name: 'generateMealPlan',
    description:
      'Arma el plan de la semana actual con tus metas de macros. Reemplaza el plan anterior de la semana.',
  })
  @Auth()
  generateMealPlan(@GetUser() user: User) {
    return this.mealPlanService.generate(user);
  }

  @Query(() => MealPlan, {
    name: 'currentMealPlan',
    description: 'Tu plan de la semana actual.',
  })
  @Auth()
  currentMealPlan(@GetUser() user: User) {
    return this.mealPlanService.getCurrent(user.id);
  }

  @Query(() => [ShoppingItem], {
    name: 'shoppingList',
    description:
      'Lista de compras de la semana: cantidades totales por ingrediente.',
  })
  @Auth()
  shoppingList(@GetUser() user: User) {
    return this.mealPlanService.getShoppingList(user.id);
  }
}
