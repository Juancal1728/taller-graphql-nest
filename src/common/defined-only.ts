/**
 * Quita las claves sin valor. Así un update parcial no pisa columnas con undefined
 * (class-transformer puede dejar propiedades declaradas en undefined).
 */
export function definedOnly<T extends object>(input: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(input).filter(([, value]) => value !== undefined),
  ) as Partial<T>;
}
