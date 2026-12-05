import {
  createParamDecorator,
  ExecutionContext,
  InternalServerErrorException,
} from '@nestjs/common';
import { getRequest } from '../guards/get-request';
import { User } from '../entities/user.entity';

/** Usuario autenticado por el JWT. Funciona en rutas REST y en resolvers GraphQL. */
export const GetUser = createParamDecorator(
  (data: keyof User | undefined, context: ExecutionContext) => {
    const user = getRequest(context).user as User | undefined;
    if (!user) throw new InternalServerErrorException(`User doesn't exist`);
    return data ? (user as unknown as Record<string, unknown>)[data] : user;
  },
);
