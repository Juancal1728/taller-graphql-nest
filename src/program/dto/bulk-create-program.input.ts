import { Field, InputType } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { ArrayNotEmpty, IsArray, ValidateNested } from 'class-validator';
import { CreateProgramInput } from './create-program.input';

@InputType()
export class BulkCreateProgramInput {
  @Field(() => [CreateProgramInput])
  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => CreateProgramInput)
  programs: CreateProgramInput[];
}
