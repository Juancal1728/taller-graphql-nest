import { Field, InputType } from '@nestjs/graphql';
import { IsArray, IsIn, IsOptional } from 'class-validator';
import { ValidRoles } from '../enums/valid-roles.enum';
import { Register } from './register.input';

const ROLE_VALUES = Object.values(ValidRoles) as string[];

/** Solo superadmin. Sin roles, la cuenta nace como usuario regular (teacher). */
@InputType()
export class CreateUserInput extends Register {
  @Field(() => [String], { nullable: true })
  @IsOptional()
  @IsArray()
  @IsIn(ROLE_VALUES, { each: true })
  roles?: string[];
}
