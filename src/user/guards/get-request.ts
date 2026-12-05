import { ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';

type RequestWithUser = { user?: unknown };

/** Devuelve el request de Express, sea una ruta REST o una operación GraphQL. */
export function getRequest(context: ExecutionContext): RequestWithUser {
  if (context.getType() === 'http')
    return context.switchToHttp().getRequest<RequestWithUser>();
  return GqlExecutionContext.create(context).getContext<{
    req: RequestWithUser;
  }>().req;
}
