import { ExecutionContext, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { getRequest } from '../get-request';

/** Valida el JWT tanto en rutas REST como en operaciones GraphQL. */
@Injectable()
export class GraphQlAuthGuard extends AuthGuard('jwt') {
  getRequest(context: ExecutionContext) {
    return getRequest(context);
  }
}
