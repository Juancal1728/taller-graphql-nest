import { registerEnumType } from '@nestjs/graphql';

/** Unidad de una línea de receta: gramos, mililitros o unidades (se convierte con gramsPerUnit). */
export enum Unit {
  GRAMS = 'g',
  MILLILITERS = 'ml',
  UNIT = 'unidad',
}

registerEnumType(Unit, { name: 'Unit' });
