import { Field, Float, ID, ObjectType } from '@nestjs/graphql';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { decimalTransformer } from '../../common/transformers/decimal.transformer';
import { Unit } from '../enums/unit.enum';
import { Ingredient } from './ingredient.entity';
import { Recipe } from './recipe.entity';

@ObjectType({
  description:
    'Línea de una receta: cantidad de un ingrediente para la receta completa',
})
@Entity('recipe_ingredients')
@Unique(['recipeId', 'ingredientId'])
export class RecipeIngredient {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  recipeId: string;

  // Al borrar la receta se borran sus líneas
  @ManyToOne(() => Recipe, (recipe) => recipe.ingredients, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'recipeId' })
  recipe: Recipe;

  @Column()
  ingredientId: string;

  // No se puede borrar un ingrediente que esté en uso en alguna receta
  @Field(() => Ingredient)
  @ManyToOne(() => Ingredient, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'ingredientId' })
  ingredient: Ingredient;

  // Cantidad para la receta completa (no por porción)
  @Field(() => Float)
  @Column({
    type: 'numeric',
    precision: 8,
    scale: 2,
    transformer: decimalTransformer,
  })
  quantity: number;

  @Field(() => Unit)
  @Column({ type: 'enum', enum: Unit })
  unit: Unit;
}
