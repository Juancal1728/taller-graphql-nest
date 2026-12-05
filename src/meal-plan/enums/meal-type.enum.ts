import { registerEnumType } from '@nestjs/graphql';

/** Franja de una comida dentro del día. El orden de declaración es el orden en que se muestran. */
export enum MealType {
  BREAKFAST = 'BREAKFAST',
  LUNCH = 'LUNCH',
  DINNER = 'DINNER',
  SNACK = 'SNACK',
}

registerEnumType(MealType, { name: 'MealType' });
