import { Field, InputType, Int } from '@nestjs/graphql';
import {
  IsInt,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

@InputType()
export class GradeInput {
  @Field(() => String)
  @IsString()
  @MinLength(2)
  @MaxLength(60)
  subject: string;

  @Field(() => Int)
  @IsInt()
  @Min(0)
  @Max(5)
  grade: number;
}
