import { Field, ID, Int, ObjectType } from '@nestjs/graphql';
import { IngredientType } from '../../catalog/enums/ingredient-type.enum';
import { Unit } from '../../catalog/enums/unit.enum';

/** Línea de la lista de compras: cantidad total de un ingrediente para la semana. */
@ObjectType({ description: 'Línea de la lista de compras semanal' })
export class ShoppingItem {
  @Field(() => ID)
  ingredientId: string;

  @Field()
  name: string;

  @Field(() => IngredientType)
  type: IngredientType;

  @Field(() => Int, {
    description: 'Cantidad a comprar, redondeada hacia arriba',
  })
  quantity: number;

  @Field(() => Unit)
  unit: Unit;

  @Field({
    description:
      'Texto listo para mostrar, p. ej. "1,2 kg de pechuga de pollo"',
  })
  label: string;
}
