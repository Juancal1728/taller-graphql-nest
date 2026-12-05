import { ParseUUIDPipe } from '@nestjs/common';
import { Args, ID, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { Auth } from '../user/decorators/auth.decorator';
import { GetUser } from '../user/decorators/get-user.decorator';
import { User } from '../user/entities/user.entity';
import { FridgeService } from './fridge.service';
import { FridgeItem } from './entities/fridge-item.entity';
import { FridgeSuggestion } from './types/fridge-suggestion.type';

@Resolver()
export class FridgeResolver {
  constructor(private readonly fridgeService: FridgeService) {}

  @Query(() => [FridgeItem], {
    name: 'fridgeItems',
    description: 'Ingredientes de tu nevera, por nombre.',
  })
  @Auth()
  fridgeItems(@GetUser() user: User) {
    return this.fridgeService.list(user.id);
  }

  @Query(() => [FridgeSuggestion], {
    name: 'fridgeSuggestions',
    description:
      'Recetas que puedes preparar con tu nevera. maxMissing permite faltantes (0 a 10).',
  })
  @Auth()
  fridgeSuggestions(
    @GetUser() user: User,
    @Args('maxMissing', { type: () => Int, defaultValue: 0 })
    maxMissing: number,
  ) {
    return this.fridgeService.suggestions(user.id, maxMissing);
  }

  @Mutation(() => FridgeItem, {
    name: 'addFridgeIngredient',
    description: 'Agrega un ingrediente a tu nevera.',
  })
  @Auth()
  addFridgeIngredient(
    @Args('ingredientId', { type: () => ID }, ParseUUIDPipe)
    ingredientId: string,
    @GetUser() user: User,
  ) {
    return this.fridgeService.add(user.id, ingredientId);
  }

  @Mutation(() => Boolean, {
    name: 'removeFridgeIngredient',
    description: 'Quita un ingrediente de tu nevera.',
  })
  @Auth()
  removeFridgeIngredient(
    @Args('ingredientId', { type: () => ID }, ParseUUIDPipe)
    ingredientId: string,
    @GetUser() user: User,
  ) {
    return this.fridgeService.remove(user.id, ingredientId);
  }
}
