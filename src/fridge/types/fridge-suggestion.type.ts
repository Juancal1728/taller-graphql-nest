import { Field, Int, ObjectType } from '@nestjs/graphql';
import { Ingredient } from '../../catalog/entities/ingredient.entity';
import { Recipe } from '../../catalog/entities/recipe.entity';

/** Receta que se puede preparar con la nevera, o a la que le faltan pocos ingredientes. */
@ObjectType({ description: 'Sugerencia de receta según la nevera del usuario' })
export class FridgeSuggestion {
  @Field(() => Recipe)
  recipe: Recipe;

  @Field(() => Int, {
    description: 'Ingredientes de la receta que ya están en la nevera',
  })
  matchedIngredients: number;

  @Field(() => Int, { description: 'Total de ingredientes de la receta' })
  totalIngredients: number;

  @Field(() => [Ingredient], { description: 'Ingredientes que faltan' })
  missingIngredients: Ingredient[];

  @Field({ description: 'true si no falta ningún ingrediente' })
  canPrepare: boolean;
}
