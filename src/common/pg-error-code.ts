/**
 * Código de error de PostgreSQL (p. ej. 23505 por clave única, 23503 por llave foránea).
 * Los errores de TypeORM llegan sin tipo, así que se valida antes de leerlo.
 */
export function pgErrorCode(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null || !('code' in error))
    return undefined;
  return typeof error.code === 'string' ? error.code : undefined;
}
