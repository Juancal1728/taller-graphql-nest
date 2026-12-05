import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Club } from './entities/club.entity';
import { CreateClubInput } from './dto/create-club.input';
import { UpdateClubInput } from './dto/update-club.input';
import { AddMembersInput } from './dto/add-members.input';
import { PaginationInput } from '../common/dto/pagination.input';
import { User } from '../user/entities/user.entity';
import { PRIVILEGED_ROLES } from '../user/enums/valid-roles.enum';
import { Student } from '../student/entities/student.entity';
import { definedOnly } from '../common/defined-only';
import { runInTransaction } from '../common/run-in-transaction';
import { pgErrorCode } from '../common/pg-error-code';

const CREATED_BY = { createdBy: true } as const;
const DETAIL = { createdBy: true, members: true } as const;
const DEFAULT_LIMIT = 10;

@Injectable()
export class ClubService {
  private readonly logger = new Logger('ClubService');

  constructor(
    @InjectRepository(Club)
    private readonly clubRepository: Repository<Club>,
    private readonly dataSource: DataSource,
  ) {}

  create(input: CreateClubInput, owner: User): Promise<Club> {
    const club = this.clubRepository.create({ ...input, createdBy: owner });
    return this.save(club);
  }

  /** Un usuario regular ve solo sus proyectos; un administrador ve todos. */
  findAll(
    { limit = DEFAULT_LIMIT, skip = 0 }: PaginationInput,
    actor: User,
  ): Promise<Club[]> {
    return this.clubRepository.find({
      take: limit,
      skip,
      order: { name: 'ASC' },
      relations: CREATED_BY,
      where: isPrivileged(actor) ? {} : { createdBy: { id: actor.id } },
    });
  }

  /** Dueño o administrador. Otro usuario recibe Forbidden. */
  async findVisible(id: string, actor: User): Promise<Club> {
    const club = await this.findOne(id);
    if (!canManage(club, actor)) {
      throw new ForbiddenException(
        'Solo el creador o un administrador puede ver este proyecto',
      );
    }
    return club;
  }

  async findOne(id: string): Promise<Club> {
    const club = await this.clubRepository.findOne({
      where: { id },
      relations: DETAIL,
    });
    if (!club) throw new NotFoundException(`Club ${id} not found`);
    return club;
  }

  /** Dueño o administrador. */
  async update(id: string, input: UpdateClubInput, actor: User): Promise<Club> {
    const club = await this.findOne(id);
    this.assertCanManage(club, actor);
    return this.save(this.clubRepository.merge(club, definedOnly(input)));
  }

  /** Dueño o administrador. */
  async remove(id: string, actor: User): Promise<boolean> {
    const club = await this.findOne(id);
    this.assertCanManage(club, actor);
    await this.clubRepository.delete({ id: club.id });
    return true;
  }

  /**
   * Dueño o administrador. Solo suma estudiantes ya registrados, sin repetir,
   * y respeta el tope maxMembers. Todo o nada: una sola transacción.
   */
  async addMembers(
    id: string,
    input: AddMembersInput,
    actor: User,
  ): Promise<Club> {
    const club = await this.findOne(id);
    this.assertCanManage(club, actor);

    await runInTransaction(
      this.dataSource,
      async (manager) => {
        const members = await manager.find(Student, {
          where: { club: { id } },
        });

        for (const email of input.emails) {
          if (members.some((member) => member.email === email)) continue;

          const student = await manager.findOneBy(Student, { email });
          if (!student)
            throw new NotFoundException(
              `No existe un estudiante con el correo ${email}`,
            );
          members.push(student);
        }

        if (members.length > club.maxMembers) {
          throw new BadRequestException(
            `El proyecto ${club.name} admite ${club.maxMembers} miembros`,
          );
        }

        // update() evita el hook de Student que reescribe el apodo
        for (const member of members) {
          await manager.update(Student, { id: member.id }, { club: { id } });
        }
      },
      (error) => this.handleException(error),
    );

    return this.findOne(id);
  }

  private assertCanManage(club: Club, actor: User): void {
    if (!canManage(club, actor)) {
      throw new ForbiddenException(
        'Solo el creador o un administrador puede modificar este proyecto',
      );
    }
  }

  private async save(club: Club): Promise<Club> {
    try {
      return await this.clubRepository.save(club);
    } catch (error) {
      this.handleException(error);
    }
  }

  private handleException(error: any): never {
    if (error instanceof HttpException) throw error;

    if (pgErrorCode(error) === '23505')
      throw new ConflictException('Ya existe un proyecto con ese nombre');

    this.logger.error(error);
    throw new InternalServerErrorException(
      'Unexpected error, check server logs',
    );
  }
}

function isPrivileged(actor: User): boolean {
  return actor.roles.some((role) => PRIVILEGED_ROLES.includes(role));
}

function canManage(club: Club, actor: User): boolean {
  return club.createdBy?.id === actor.id || isPrivileged(actor);
}
