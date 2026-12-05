import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { CatalogService } from '../catalog/catalog.service';
import { Recipe } from '../catalog/entities/recipe.entity';
import { User } from '../user/entities/user.entity';
import { MealPlanEntry } from './entities/meal-plan-entry.entity';
import { MealPlan } from './entities/meal-plan.entity';
import { MealType } from './enums/meal-type.enum';
import {
  generateWeeklyPlan,
  MacroGoals,
  PlanRecipe,
} from './meal-plan-generator';
import { buildShoppingList, ShoppingItem, ShoppingLine } from './shopping-list';
import { currentWeekStart } from './week.util';

// Orden en que se muestran las comidas de un día (orden de declaración del enum)
const MEAL_ORDER = Object.values(MealType);

@Injectable()
export class MealPlanService {
  constructor(
    @InjectRepository(MealPlan) private readonly plans: Repository<MealPlan>,
    private readonly catalogService: CatalogService,
    private readonly dataSource: DataSource,
  ) {}

  /** Genera el plan de la semana actual. Si ya había uno, lo reemplaza. */
  async generate(user: User): Promise<MealPlan> {
    const goals = requireGoals(user);

    const recipes = await this.catalogService.findRecipesWithIngredients();
    if (recipes.length === 0) {
      throw new BadRequestException(
        'No hay recetas en el catálogo para armar el plan',
      );
    }
    const meals = generateWeeklyPlan(recipes.map(toPlanRecipe), goals);

    const weekStartDate = currentWeekStart();
    const planId = await this.dataSource.transaction(async (manager) => {
      // Al borrar el plan viejo se borran sus entradas (ON DELETE CASCADE)
      await manager.delete(MealPlan, { userId: user.id, weekStartDate });
      const plan = await manager.save(
        manager.create(MealPlan, { userId: user.id, weekStartDate }),
      );
      await manager.save(
        meals.map((meal) =>
          manager.create(MealPlanEntry, {
            mealPlanId: plan.id,
            recipeId: meal.recipeId,
            dayOfWeek: meal.dayOfWeek,
            mealType: meal.mealType,
          }),
        ),
      );
      return plan.id;
    });

    return this.findPlanById(planId);
  }

  /** Plan de la semana actual, con sus comidas ordenadas por día y franja. */
  async getCurrent(userId: string): Promise<MealPlan> {
    const plan = await this.plans.findOneBy({
      userId,
      weekStartDate: currentWeekStart(),
    });
    if (!plan) {
      throw new NotFoundException(
        'No tienes un plan para esta semana. Ejecuta generateMealPlan primero.',
      );
    }
    return this.findPlanById(plan.id);
  }

  /** Lista de compras de la semana: lo que aporta una porción de cada comida, sumado por ingrediente. */
  async getShoppingList(userId: string): Promise<ShoppingItem[]> {
    const plan = await this.getCurrent(userId);
    const entries = plan.entries ?? [];

    const recipes = await this.catalogService.findRecipesWithIngredients([
      ...new Set(entries.map((e) => e.recipeId)),
    ]);
    const recipesById = new Map(recipes.map((recipe) => [recipe.id, recipe]));

    const lines: ShoppingLine[] = entries.flatMap((entry) => {
      const recipe = recipesById.get(entry.recipeId)!;
      return recipe.ingredients.map((line) => ({
        ingredientId: line.ingredientId,
        name: line.ingredient.name,
        type: line.ingredient.type,
        unit: line.unit,
        // La cantidad de la receta es para todas sus porciones; el plan usa una
        quantityPerServing: line.quantity / recipe.servingSize,
      }));
    });

    return buildShoppingList(lines);
  }

  private async findPlanById(id: string): Promise<MealPlan> {
    const plan = await this.plans.findOne({
      where: { id },
      relations: { entries: { recipe: { category: true } } },
    });
    if (!plan) throw new NotFoundException(`Meal plan ${id} not found`);

    plan.entries = [...(plan.entries ?? [])].sort(
      (a, b) =>
        a.dayOfWeek - b.dayOfWeek ||
        MEAL_ORDER.indexOf(a.mealType) - MEAL_ORDER.indexOf(b.mealType),
    );
    return plan;
  }
}

// Metas diarias del usuario; si falta alguna no se puede armar el plan
function requireGoals(user: User): MacroGoals {
  const { dailyCalories, dailyProtein, dailyCarbs, dailyFat } = user;
  if (
    dailyCalories == null ||
    dailyProtein == null ||
    dailyCarbs == null ||
    dailyFat == null
  ) {
    throw new BadRequestException(
      'Configura tus metas de calorías, proteína, carbohidratos y grasas con updateMacroGoals antes de generar el plan',
    );
  }
  return {
    calories: dailyCalories,
    protein: dailyProtein,
    carbs: dailyCarbs,
    fat: dailyFat,
  };
}

function toPlanRecipe(recipe: Recipe): PlanRecipe {
  return {
    id: recipe.id,
    name: recipe.name,
    category: recipe.category.name,
    calories: recipe.calories,
    protein: recipe.protein,
    carbs: recipe.carbs,
    fat: recipe.fat,
  };
}
