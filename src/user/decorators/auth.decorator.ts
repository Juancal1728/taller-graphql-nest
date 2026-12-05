import { applyDecorators, UseGuards } from '@nestjs/common';
import { ValidRoles } from '../enums/valid-roles.enum';
import { RoleProtected } from './role-protected/role-protected.decorator';
import { GraphQlAuthGuard } from '../guards/graph-auth/graph-auth.guard';
import { UserRoleGuard } from '../guards/user-role/user-role.guard';

/** Protege una operación GraphQL: JWT válido y, si se pasan roles, al menos uno. */
export function Auth(...roles: ValidRoles[]) {
  return applyDecorators(
    RoleProtected(...roles),
    UseGuards(GraphQlAuthGuard, UserRoleGuard),
  );
}
