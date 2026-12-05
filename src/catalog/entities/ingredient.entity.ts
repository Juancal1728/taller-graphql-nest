import { Field, Float, ID, ObjectType } from '@nestjs/graphql';
import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { decimalTransformer } from '../../common/transformers/decimal.transformer';
import { IngredientType } from '../enums/ingredient-type.enum';

@ObjectType({
  description:
    'Ingrediente del catálogo, con sus valores nutricionales por 100 g',
})
@Entity('ingredients')
export class Ingredient {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field()
  @Column({ unique: true })
  name: string;

  @Field(() => Float)
  @Column({
    type: 'numeric',
    precision: 7,
    scale: 2,
    transformer: decimalTransformer,
  })
  caloriesPer100g: number;

  @Field(() => Float)
  @Column({
    type: 'numeric',
    precision: 7,
    scale: 2,
    transformer: decimalTransformer,
  })
  proteinPer100g: number;

  @Field(() => Float)
  @Column({
    type: 'numeric',
    precision: 7,
    scale: 2,
    transformer: decimalTransformer,
  })
  carbsPer100g: number;

  @Field(() => Float)
  @Column({
    type: 'numeric',
    precision: 7,
    scale: 2,
    transformer: decimalTransformer,
  })
  fatPer100g: number;

  // Peso aproximado de una unidad (g). Sin este dato no se puede usar en recetas con cantidades en 'unidad'.
  @Field(() => Float, { nullable: true })
  @Column({
    type: 'numeric',
    precision: 7,
    scale: 2,
    nullable: true,
    transformer: decimalTransformer,
  })
  gramsPerUnit: number | null;

  @Field(() => IngredientType)
  @Column({
    type: 'enum',
    enum: IngredientType,
    default: IngredientType.PANTRY,
  })
  type: IngredientType;
}
