import { Field, ID, InputType } from '@nestjs/graphql';
import { IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

@InputType()
export class CreateCommentInput {
  @Field(() => ID)
  @IsUUID()
  clubId: string;

  @Field(() => String)
  @IsString()
  @MinLength(1)
  @MaxLength(1000)
  content: string;
}
