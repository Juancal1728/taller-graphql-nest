import { Field, InputType, Int } from '@nestjs/graphql';
import { IsOptional, IsPositive, Max, Min } from 'class-validator';

/** Máximo de registros por página: ningún listado devuelve más de esto de una vez. */
export const MAX_PAGE_SIZE = 100;

/** Paginación compartida. Omitir `limit` usa 10; omitir `skip` empieza desde el primer registro. */
@InputType()
export class PaginationInput {
  @Field(() => Int, {
    nullable: true,
    description: `Registros por página, de 1 a ${MAX_PAGE_SIZE}`,
  })
  @IsOptional()
  @IsPositive()
  @Max(MAX_PAGE_SIZE)
  limit?: number;

  @Field(() => Int, { nullable: true })
  @IsOptional()
  @Min(0)
  skip?: number;
}
