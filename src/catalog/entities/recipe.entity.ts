import { Field, Float, ID, Int, ObjectType } from '@nestjs/graphql';
import {
  Column,
  Entity,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { decimalTransformer } from '../../common/transformers/decimal.transformer';
import { Category } from './category.entity';
import { RecipeIngredient } from './recipe-ingredient.entity';

@ObjectType({ description: 'Receta del catálogo, con macros por porción' })
@Entity('recipes')
export class Recipe {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field()
  @Column()
  name: string;

  @Field(() => String, { nullable: true })
  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Field(() => Int)
  @Column({ type: 'int' })
  prepTimeMinutes: number;

  // Macros por porción, calculados desde los ingredientes al sembrar el catálogo
  @Field(() => Float)
  @Column({
    type: 'numeric',
    precision: 7,
    scale: 2,
    transformer: decimalTransformer,
  })
  calories: number;

  @Field(() => Float)
  @Column({
    type: 'numeric',
    precision: 7,
    scale: 2,
    transformer: decimalTransformer,
  })
  protein: number;

  @Field(() => Float)
  @Column({
    type: 'numeric',
    precision: 7,
    scale: 2,
    transformer: decimalTransformer,
  })
  carbs: number;

  @Field(() => Float)
  @Column({
    type: 'numeric',
    precision: 7,
    scale: 2,
    transformer: decimalTransformer,
  })
  fat: number;

  // Porciones que rinde la receta completa
  @Field(() => Int)
  @Column({ type: 'int', default: 1 })
  servingSize: number;

  @Column()
  categoryId: string;

  @Field(() => Category)
  @ManyToOne(() => Category, { nullable: false, onDelete: 'RESTRICT' })
  category: Category;

  @Field(() => [RecipeIngredient])
  @OneToMany(() => RecipeIngredient, (line) => line.recipe, { cascade: true })
  ingredients: RecipeIngredient[];
}
