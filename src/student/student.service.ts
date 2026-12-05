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
import { isUUID } from 'class-validator';
import { Student } from './entities/student.entity';
import { Grade } from './entities/grade.entity';
import { CreateStudentInput } from './dto/create-student.input';
import { UpdateStudentInput } from './dto/update-student.input';
import { PaginationInput } from '../common/dto/pagination.input';
import { definedOnly } from '../common/defined-only';
import { runInTransaction } from '../common/run-in-transaction';
import { pgErrorCode } from '../common/pg-error-code';

const DEFAULT_LIMIT = 10;

@Injectable()
export class StudentService {
  private readonly logger = new Logger('StudentService');

  constructor(
    @InjectRepository(Student)
    private readonly studentRepository: Repository<Student>,
    @InjectRepository(Grade)
    private readonly gradeRepository: Repository<Grade>,
    private readonly dataSource: DataSource,
  ) {}

  create({
    grades = [],
    favoriteSubjects = [],
    ...details
  }: CreateStudentInput): Promise<Student> {
    const student = this.studentRepository.create({
      ...details,
      favoriteSubjects,
      grades: grades.map((grade) => this.gradeRepository.create(grade)),
    });
    return this.save(student);
  }

  findAll({
    limit = DEFAULT_LIMIT,
    skip = 0,
  }: PaginationInput): Promise<Student[]> {
    return this.studentRepository.find({
      take: limit,
      skip,
      order: { name: 'ASC' },
    });
  }

  /** Busca por id (UUID) o por nombre / apodo, sin distinguir mayúsculas. */
  async findOne(term: string): Promise<Student> {
    const student = isUUID(term)
      ? await this.studentRepository.findOneBy({ id: term })
      : await this.studentRepository
          .createQueryBuilder('student')
          .leftJoinAndSelect('student.grades', 'grades')
          .where(
            'UPPER(student.name) = :name OR student.nickname = :nickname',
            {
              name: term.toUpperCase(),
              nickname: term.toLowerCase(),
            },
          )
          .getOne();

    if (!student) throw new NotFoundException(`Student with ${term} not found`);
    return student;
  }

  async update(
    id: string,
    { grades, ...details }: UpdateStudentInput,
  ): Promise<Student> {
    const student = await this.studentRepository.preload({
      id,
      ...definedOnly(details),
    });
    if (!student)
      throw new NotFoundException(`Student with id ${id} not found`);

    await runInTransaction(
      this.dataSource,
      async (manager) => {
        if (grades) {
          await manager.delete(Grade, { student: { id } });
          student.grades = grades.map((grade) =>
            this.gradeRepository.create(grade),
          );
        }
        await manager.save(student);
      },
      (error) => this.handleException(error),
    );

    return this.findOne(id);
  }

  async remove(id: string): Promise<boolean> {
    const student = await this.findOne(id);
    await this.studentRepository.remove(student);
    return true;
  }

  /** Solo lo usa el seed: borra todos los estudiantes. */
  async removeAll(): Promise<void> {
    await this.studentRepository.createQueryBuilder().delete().execute();
  }

  private async save(student: Student): Promise<Student> {
    try {
      return await this.studentRepository.save(student);
    } catch (error) {
      this.handleException(error);
    }
  }

  private handleException(error: any): never {
    if (error instanceof HttpException) throw error;

    if (pgErrorCode(error) === '23505')
      throw new ConflictException('Ya existe un estudiante con ese correo');

    this.logger.error(error);
    throw new InternalServerErrorException(
      'Unexpected error, check server logs',
    );
  }
}
