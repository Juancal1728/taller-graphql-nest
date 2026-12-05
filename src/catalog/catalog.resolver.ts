import { ParseUUIDPipe } from '@nestjs/common';
import { Args, ID, Query, Resolver } from '@nestjs/graphql';
import { PaginationInput } from '../common/dto/pagination.input';
import { Auth } from '../user/decorators/auth.decorator';
import { CatalogService } from './catalog.service';
import { Category } from './entities/category.entity';
import { Ingredient } from './entities/ingredient.entity';
import { Recipe } from './entities/recipe.entity';

@Resolver()
export class CatalogResolver {
  constructor(private readonly catalogService: CatalogService) {}

  @Query(() => [Category], {
    name: 'categories',
    description: 'Categorías de recetas, por nombre.',
  })
  @Auth()
  categories() {
    return this.catalogService.findCategories();
  }

  @Query(() => [Ingredient], {
    name: 'ingredients',
    description: 'Ingredientes paginados, por nombre.',
  })
  @Auth()
  ingredients(@Args('paginationInput') paginationInput: PaginationInput) {
    return this.catalogService.findIngredients(paginationInput);
  }

  @Query(() => [Recipe], {
    name: 'recipes',
    description: 'Recetas paginadas, por nombre.',
  })
  @Auth()
  recipes(@Args('paginationInput') paginationInput: PaginationInput) {
    return this.catalogService.findRecipes(paginationInput);
  }

  @Query(() => Recipe, {
    name: 'recipe',
    description: 'Una receta por id, con sus ingredientes.',
  })
  @Auth()
  recipe(@Args('id', { type: () => ID }, ParseUUIDPipe) id: string) {
    return this.catalogService.findRecipe(id);
  }
}
