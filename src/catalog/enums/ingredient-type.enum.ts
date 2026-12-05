import { registerEnumType } from '@nestjs/graphql';

/** Dónde se compra o se guarda un ingrediente. Agrupa la lista de compras. */
export enum IngredientType {
  FRESH = 'FRESH', // frutas, verduras y tubérculos
  PROTEIN = 'PROTEIN', // carnes, pescados y tofu
  DAIRY = 'DAIRY', // lácteos y huevos
  PANTRY = 'PANTRY', // granos, aceites, frutos secos y despensa en general
}

registerEnumType(IngredientType, { name: 'IngredientType' });
