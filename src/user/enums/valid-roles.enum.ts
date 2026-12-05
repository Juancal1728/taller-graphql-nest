export enum ValidRoles {
  admin = 'admin',
  teacher = 'teacher',
  superUser = 'super-user',
}

/** Roles que pueden modificar contenido ajeno (proyectos y comentarios). */
export const PRIVILEGED_ROLES: readonly string[] = [
  ValidRoles.admin,
  ValidRoles.superUser,
];
