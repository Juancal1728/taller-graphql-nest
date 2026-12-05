import { Field, InputType, Int } from '@nestjs/graphql';
import { IsOptional, IsPositive, Min } from 'class-validator';

/** Paginación compartida por clubes y comentarios. Omitir `skip` empieza desde el primer registro. */
@InputType()
export class PaginationInput {
  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsPositive()
  limit?: number;

  @Field(() => Int, { nullable: true })
  @IsOptional()
  @Min(0)
  skip?: number;
}
