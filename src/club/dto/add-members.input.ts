import { Field, InputType } from '@nestjs/graphql';
import { ArrayNotEmpty, IsArray, IsEmail } from 'class-validator';

@InputType({
  description: 'Correos de estudiantes existentes que se suman al proyecto',
})
export class AddMembersInput {
  @Field(() => [String], {
    description: 'Correos de estudiantes ya registrados',
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsEmail({}, { each: true })
  emails: string[];
}
