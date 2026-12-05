import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { PaginationInput } from '../common/dto/pagination.input';
import { Category } from './entities/category.entity';
import { Ingredient } from './entities/ingredient.entity';
import { RecipeIngredient } from './entities/recipe-ingredient.entity';
import { Recipe } from './entities/recipe.entity';
import { CATEGORIES } from './data/categories.data';
import { INGREDIENTS } from './data/ingredients.data';
import { RECIPES } from './data/recipes.data';
import { computeMacrosPerServing } from './recipe-macros';

const DEFAULT_LIMIT = 10;

/**
 * Catálogo de recetas e ingredientes. Solo lectura para los clientes: el catálogo
 * se carga con el seed. Los demás módulos (nevera y plan semanal) lo consultan por aquí.
 */
@Injectable()
export class CatalogService {
  private readonly logger = new Logger('CatalogService');

  constructor(
    @InjectRepository(Category)
    private readonly categories: Repository<Category>,
    @InjectRepository(Ingredient)
    private readonly ingredients: Repository<Ingredient>,
    @InjectRepository(Recipe) private readonly recipes: Repository<Recipe>,
    @InjectRepository(RecipeIngredient)
    private readonly recipeIngredients: Repository<RecipeIngredient>,
  ) {}

  findCategories(): Promise<Category[]> {
    return this.categories.find({ order: { name: 'ASC' } });
  }

  findIngredients({
    limit = DEFAULT_LIMIT,
    skip = 0,
  }: PaginationInput): Promise<Ingredient[]> {
    return this.ingredients.find({ take: limit, skip, order: { name: 'ASC' } });
  }

  findIngredient(id: string): Promise<Ingredient> {
    return this.ingredients.findOneBy({ id }).then((ingredient) => {
      if (!ingredient)
        throw new NotFoundException(`Ingredient ${id} not found`);
      return ingredient;
    });
  }

  findRecipes({
    limit = DEFAULT_LIMIT,
    skip = 0,
  }: PaginationInput): Promise<Recipe[]> {
    return this.recipes.find({
      take: limit,
      skip,
      order: { name: 'ASC' },
      relations: { category: true, ingredients: { ingredient: true } },
    });
  }

  async findRecipe(id: string): Promise<Recipe> {
    const recipe = await this.recipes.findOne({
      where: { id },
      relations: { category: true, ingredients: { ingredient: true } },
    });
    if (!recipe) throw new NotFoundException(`Recipe ${id} not found`);
    return recipe;
  }

  /** Recetas con su categoría y sus ingredientes. Sin ids, devuelve todo el catálogo. */
  findRecipesWithIngredients(recipeIds?: string[]): Promise<Recipe[]> {
    return this.recipes.find({
      where: recipeIds ? { id: In(recipeIds) } : {},
      relations: { category: true, ingredients: { ingredient: true } },
    });
  }

  /** Ids de las recetas que usan al menos uno de los ingredientes dados. */
  async findRecipeIdsUsingIngredients(
    ingredientIds: string[],
  ): Promise<string[]> {
    if (ingredientIds.length === 0) return [];
    const lines = await this.recipeIngredients.find({
      where: { ingredientId: In(ingredientIds) },
      select: { recipeId: true },
    });
    return [...new Set(lines.map((line) => line.recipeId))];
  }

  /**
   * Carga las categorías, los ingredientes y las recetas del seed. Es idempotente:
   * lo que ya existe (por nombre) se deja como está.
   */
  async seed(): Promise<void> {
    const categoryIds = new Map<string, string>();
    for (const name of CATEGORIES) {
      const existing = await this.categories.findOneBy({ name });
      const category =
        existing ??
        (await this.categories.save(this.categories.create({ name })));
      categoryIds.set(name, category.id);
    }

    const ingredientsByName = new Map<string, Ingredient>();
    for (const seed of INGREDIENTS) {
      const existing = await this.ingredients.findOneBy({ name: seed.name });
      ingredientsByName.set(
        seed.name,
        existing ??
          (await this.ingredients.save(this.ingredients.create(seed))),
      );
    }

    for (const seed of RECIPES) {
      if (await this.recipes.existsBy({ name: seed.name })) continue;

      const lines = seed.ingredients.map((line) => {
        const ingredient = ingredientsByName.get(line.ingredient);
        if (!ingredient)
          throw new Error(
            `Seed: ingrediente "${line.ingredient}" no existe (receta "${seed.name}")`,
          );
        return { ingredient, quantity: line.quantity, unit: line.unit };
      });
      const macros = computeMacrosPerServing(lines, seed.servingSize);

      const recipe = this.recipes.create({
        name: seed.name,
        description: seed.description,
        prepTimeMinutes: seed.prepTimeMinutes,
        servingSize: seed.servingSize,
        categoryId: categoryIds.get(seed.category)!,
        ...macros,
        ingredients: lines.map((line) =>
          this.recipeIngredients.create({
            ...line,
            ingredientId: line.ingredient.id,
          }),
        ),
      });
      await this.recipes.save(recipe);
    }

    this.logger.log(
      `Catálogo listo: ${CATEGORIES.length} categorías, ${INGREDIENTS.length} ingredientes, ${RECIPES.length} recetas`,
    );
  }
}
