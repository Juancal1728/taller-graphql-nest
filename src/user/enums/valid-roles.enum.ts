import { registerEnumType } from '@nestjs/graphql';

/**
 * Dos roles, como pide el enunciado: el superadmin administra todo y el usuario
 * regular gestiona lo suyo. No hay un tercer rol de "administrador": el superadmin
 * cumple ese papel en los proyectos y comentarios ajenos.
 */
export enum ValidRoles {
  superadmin = 'superadmin',
  user = 'user',
}

registerEnumType(ValidRoles, {
  name: 'ValidRoles',
  description: 'Roles de la aplicación: superadmin o user',
});

/** Roles que pueden modificar contenido ajeno (proyectos y comentarios). */
export const PRIVILEGED_ROLES: readonly string[] = [ValidRoles.superadmin];
