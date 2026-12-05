import { Field, InputType, Int } from '@nestjs/graphql';
import {
  IsInt,
  IsPositive,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

@InputType()
export class CreateProgramInput {
  @Field(() => String)
  @IsString()
  @MinLength(3)
  @MaxLength(120)
  name: string;

  @Field(() => String)
  @IsString()
  @Matches(/^[A-Z]{3,6}$/, {
    message: 'code must have between 3 and 6 uppercase letters',
  })
  code: string;

  @Field(() => Int)
  @IsInt()
  @IsPositive()
  credits: number;
}
