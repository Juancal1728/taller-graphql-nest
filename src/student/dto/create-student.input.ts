import { Field, InputType, Int } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { Gender } from '../enums/gender.enum';
import { GradeInput } from './grade.input';

@InputType()
export class CreateStudentInput {
  @Field(() => String)
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name: string;

  @Field(() => Int)
  @IsInt()
  @Min(1)
  @Max(120)
  age: number;

  @Field(() => String)
  @IsEmail()
  email: string;

  @Field(() => Boolean)
  @IsBoolean()
  isActive: boolean;

  @Field(() => Gender)
  @IsEnum(Gender)
  gender: Gender;

  @Field(() => [String], { nullable: true })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  favoriteSubjects?: string[];

  @Field(() => [GradeInput], { nullable: true })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => GradeInput)
  grades?: GradeInput[];
}
