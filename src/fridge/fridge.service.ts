import {
  ConflictException,
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CatalogService } from '../catalog/catalog.service';
import { Recipe } from '../catalog/entities/recipe.entity';
import { FridgeItem } from './entities/fridge-item.entity';
import { FridgeSuggestion } from './types/fridge-suggestion.type';
import { SuggestionRecipe, suggestRecipes } from './fridge-suggestions';
import { pgErrorCode } from '../common/pg-error-code';

const MAX_MISSING_LIMIT = 10;

@Injectable()
export class FridgeService {
  constructor(
    @InjectRepository(FridgeItem)
    private readonly items: Repository<FridgeItem>,
    private readonly catalogService: CatalogService,
  ) {}

  list(userId: string): Promise<FridgeItem[]> {
    return this.items.find({
      where: { userId },
      relations: { ingredient: true },
      order: { ingredient: { name: 'ASC' } },
    });
  }

  async add(userId: string, ingredientId: string): Promise<FridgeItem> {
    const ingredient = await this.catalogService.findIngredient(ingredientId);
    try {
      return await this.items.save(
        this.items.create({ userId, ingredientId, ingredient }),
      );
    } catch (error: any) {
      // La restricción única (userId, ingredientId) rechaza un ingrediente repetido
      if (pgErrorCode(error) === '23505')
        throw new ConflictException('El ingrediente ya está en tu nevera');
      throw error;
    }
  }

  async remove(userId: string, ingredientId: string): Promise<boolean> {
    const item = await this.items.findOneBy({ userId, ingredientId });
    if (!item)
      throw new NotFoundException('El ingrediente no está en tu nevera');
    await this.items.delete({ id: item.id });
    return true;
  }

  /**
   * Recetas que se pueden preparar con la nevera, o a las que les faltan como mucho
   * `maxMissing` ingredientes. Solo se consideran recetas que comparten al menos un ingrediente.
   */
  async suggestions(
    userId: string,
    maxMissing: number,
  ): Promise<FridgeSuggestion[]> {
    if (maxMissing < 0 || maxMissing > MAX_MISSING_LIMIT) {
      throw new BadRequestException(
        `maxMissing debe estar entre 0 y ${MAX_MISSING_LIMIT}`,
      );
    }

    const ingredientIds = (await this.items.findBy({ userId })).map(
      (item) => item.ingredientId,
    );
    if (ingredientIds.length === 0) return [];

    const recipeIds =
      await this.catalogService.findRecipeIdsUsingIngredients(ingredientIds);
    const recipes =
      await this.catalogService.findRecipesWithIngredients(recipeIds);

    const recipesById = new Map(recipes.map((recipe) => [recipe.id, recipe]));
    const ingredientsById = new Map(
      recipes.flatMap((recipe) =>
        recipe.ingredients.map(
          (line) => [line.ingredientId, line.ingredient] as const,
        ),
      ),
    );

    return suggestRecipes(
      recipes.map(toSuggestionRecipe),
      ingredientIds,
      maxMissing,
    ).map((suggestion) => ({
      recipe: recipesById.get(suggestion.recipe.id)!,
      matchedIngredients: suggestion.matchedIngredients,
      totalIngredients: suggestion.totalIngredients,
      missingIngredients: suggestion.missingIngredients.map((ingredient) =>
        ingredientsById.get(ingredient.id)!,
      ),
      canPrepare: suggestion.canPrepare,
    }));
  }
}

function toSuggestionRecipe(recipe: Recipe): SuggestionRecipe {
  return {
    id: recipe.id,
    name: recipe.name,
    prepTimeMinutes: recipe.prepTimeMinutes,
    calories: recipe.calories,
    protein: recipe.protein,
    carbs: recipe.carbs,
    fat: recipe.fat,
    category: { id: recipe.category.id, name: recipe.category.name },
    ingredients: recipe.ingredients.map((line) => ({
      id: line.ingredientId,
      name: line.ingredient.name,
    })),
  };
}
