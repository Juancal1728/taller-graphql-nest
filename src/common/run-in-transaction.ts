import { DataSource, EntityManager } from 'typeorm';

/**
 * Ejecuta `work` dentro de una transacción: si algo falla, revierte todo y entrega
 * el error a `onError`, que decide cómo traducirlo (por ejemplo, a una excepción HTTP).
 */
export async function runInTransaction<T>(
  dataSource: DataSource,
  work: (manager: EntityManager) => Promise<T>,
  onError: (error: unknown) => never,
): Promise<T> {
  const queryRunner = dataSource.createQueryRunner();
  await queryRunner.connect();
  await queryRunner.startTransaction();
  try {
    const result = await work(queryRunner.manager);
    await queryRunner.commitTransaction();
    return result;
  } catch (error) {
    await queryRunner.rollbackTransaction();
    return onError(error);
  } finally {
    await queryRunner.release();
  }
}
