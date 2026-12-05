import {
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Program } from './entities/program.entity';
import { CreateProgramInput } from './dto/create-program.input';
import { BulkCreateProgramInput } from './dto/bulk-create-program.input';
import { AssignStudentsInput } from './dto/assign-students.input';
import { PaginationInput } from '../common/dto/pagination.input';
import { runInTransaction } from '../common/run-in-transaction';
import { pgErrorCode } from '../common/pg-error-code';
import { Student } from '../student/entities/student.entity';
import { User } from '../user/entities/user.entity';

const DEFAULT_LIMIT = 10;

@Injectable()
export class ProgramService {
  private readonly logger = new Logger('ProgramService');

  constructor(
    @InjectRepository(Program)
    private readonly programRepository: Repository<Program>,
    private readonly dataSource: DataSource,
  ) {}

  create(input: CreateProgramInput, owner: User): Promise<Program> {
    const program = this.programRepository.create({
      ...input,
      createdBy: owner,
    });
    return this.save(program);
  }

  findAll({
    limit = DEFAULT_LIMIT,
    skip = 0,
  }: PaginationInput): Promise<Program[]> {
    return this.programRepository.find({
      take: limit,
      skip,
      order: { name: 'ASC' },
      relations: { createdBy: true },
    });
  }

  async findOne(id: string): Promise<Program> {
    const program = await this.programRepository.findOne({
      where: { id },
      relations: { students: true, createdBy: true },
    });
    if (!program)
      throw new NotFoundException(`Program with id ${id} not found`);
    return program;
  }

  /** Todo o nada: si un programa falla, no se crea ninguno. */
  bulkCreate(
    { programs }: BulkCreateProgramInput,
    owner: User,
  ): Promise<Program[]> {
    return runInTransaction(
      this.dataSource,
      (manager) =>
        manager.save(
          programs.map((input) =>
            manager.create(Program, { ...input, createdBy: owner }),
          ),
        ),
      (error) => this.handleException(error),
    );
  }

  /** Conserva los estudiantes que ya tiene el programa y agrega solo los nuevos. */
  async assignStudents(
    id: string,
    { studentIds }: AssignStudentsInput,
  ): Promise<Program> {
    await runInTransaction(
      this.dataSource,
      async (manager) => {
        const program = await manager.findOne(Program, {
          where: { id },
          relations: { students: true },
        });
        if (!program)
          throw new NotFoundException(`Program with id ${id} not found`);

        const currentStudents = program.students ?? [];
        const currentIds = new Set(
          currentStudents.map((student) => student.id),
        );
        const newIds = [...new Set(studentIds)].filter(
          (studentId) => !currentIds.has(studentId),
        );

        const newStudents: Student[] = [];
        for (const studentId of newIds) {
          const student = await manager.findOneBy(Student, { id: studentId });
          if (!student)
            throw new NotFoundException(
              `Student with id ${studentId} not found`,
            );
          newStudents.push(student);
        }

        program.students = [...currentStudents, ...newStudents];
        await manager.save(program);
      },
      (error) => this.handleException(error),
    );

    return this.findOne(id);
  }

  private async save(program: Program): Promise<Program> {
    try {
      return await this.programRepository.save(program);
    } catch (error) {
      this.handleException(error);
    }
  }

  private handleException(error: any): never {
    if (error instanceof HttpException) throw error;

    if (pgErrorCode(error) === '23505')
      throw new ConflictException(
        'Ya existe un programa con ese nombre o código',
      );

    this.logger.error(error);
    throw new InternalServerErrorException(
      'Unexpected error, check server logs',
    );
  }
}
