import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { META_ROLES } from '../../decorators/role-protected/role-protected.decorator';
import { User } from '../../entities/user.entity';
import { getRequest } from '../get-request';

@Injectable()
export class UserRoleGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const validRoles = this.reflector.get<string[] | undefined>(
      META_ROLES,
      context.getHandler(),
    );
    if (!validRoles || validRoles.length === 0) return true;

    const user = getRequest(context).user as User | undefined;
    if (!user) throw new BadRequestException('user not found');

    if (user.roles.some((role) => validRoles.includes(role))) return true;

    throw new ForbiddenException(`User ${user.fullName} needs a valid role`);
  }
}
