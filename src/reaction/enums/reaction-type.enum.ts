import { registerEnumType } from '@nestjs/graphql';

export enum ReactionType {
  LIKE = 'LIKE',
  LOVE = 'LOVE',
  INSIGHTFUL = 'INSIGHTFUL',
}

registerEnumType(ReactionType, { name: 'ReactionType' });
