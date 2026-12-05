import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  OnApplicationBootstrap,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcrypt';
import { User } from './entities/user.entity';
import { JwtPayload } from './interfaces/jwt.interface';
import { CreateUserInput } from './dto/create-user.input';
import { Login } from './dto/login.input';
import { Register } from './dto/register.input';
import { UpdateUserInput } from './dto/update-user.input';
import { MacroGoalsInput } from './dto/macro-goals.input';
import { AuthResponse } from './dto/auth-response.input';
import { definedOnly } from '../common/defined-only';
import { pgErrorCode } from '../common/pg-error-code';
import { ValidRoles } from './enums/valid-roles.enum';

const DEFAULT_ROLES: ValidRoles[] = [ValidRoles.user];
const SALT_ROUNDS = 10;

@Injectable()
export class UserService implements OnApplicationBootstrap {
  private readonly logger = new Logger('UserService');

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly jwtService: JwtService,
  ) {}

  /** Registro público: la cuenta siempre nace como usuario regular. */
  async signup(input: Register): Promise<AuthResponse> {
    const user = await this.persist({ ...input, roles: DEFAULT_ROLES });
    return this.buildAuthResponse(user);
  }

  /** Solo superadmin: puede asignar roles al crear. */
  createUser(input: CreateUserInput): Promise<User> {
    return this.persist({ ...input, roles: input.roles ?? DEFAULT_ROLES });
  }

  async login(input: Login): Promise<AuthResponse> {
    const user = await this.userRepository.findOne({
      where: { email: input.email.toLowerCase().trim() },
      select: {
        id: true,
        email: true,
        password: true,
        fullName: true,
        roles: true,
        isActive: true,
      },
    });

    if (!user || !bcrypt.compareSync(input.password, user.password!)) {
      throw new UnauthorizedException('Email or password incorrect');
    }
    if (!user.isActive) throw new UnauthorizedException('User is not active');

    delete user.password;
    return this.buildAuthResponse(user);
  }

  findAll(): Promise<User[]> {
    return this.userRepository.find({ order: { fullName: 'ASC' } });
  }

  async findOne(id: string): Promise<User> {
    const user = await this.userRepository.findOneBy({ id });
    if (!user) throw new NotFoundException(`User ${id} not found`);
    return user;
  }

  /**
   * Crea el superadmin desde SUPERADMIN_EMAIL y SUPERADMIN_PASSWORD al arrancar.
   * Es idempotente: si la cuenta ya existe, solo se asegura de que tenga el rol superadmin.
   */
  async onApplicationBootstrap(): Promise<void> {
    const email = process.env.SUPERADMIN_EMAIL?.toLowerCase().trim();
    const password = process.env.SUPERADMIN_PASSWORD;
    if (!email || !password) return;

    const existing = await this.userRepository.findOneBy({ email });
    if (existing) {
      if (existing.roles.includes(ValidRoles.superadmin)) return;
      await this.userRepository.save(
        this.userRepository.merge(existing, {
          roles: [...existing.roles, ValidRoles.superadmin],
        }),
      );
      this.logger.log(
        'Rol superadmin asignado a la cuenta de SUPERADMIN_EMAIL',
      );
      return;
    }

    await this.persist({
      email,
      password,
      fullName: 'Superadmin',
      roles: [ValidRoles.superadmin],
    });
    this.logger.log('Superadmin creado desde SUPERADMIN_EMAIL');
  }

  /** Metas de macros del propio usuario. Son la base del plan semanal. */
  async updateMacroGoals(
    userId: string,
    input: MacroGoalsInput,
  ): Promise<User> {
    const user = await this.findOne(userId);
    return this.save(this.userRepository.merge(user, input));
  }

  /** Solo superadmin. Solo cambian los campos que llegan en el input. */
  async update(id: string, input: UpdateUserInput): Promise<User> {
    const { password, ...changes } = definedOnly(input);
    const user = await this.findOne(id);
    const merged = this.userRepository.merge(
      user,
      password ? { ...changes, password: this.hash(password) } : changes,
    );
    return this.save(merged);
  }

  /** Solo superadmin. Un superadmin no puede eliminarse a sí mismo. */
  async remove(id: string, actorId: string): Promise<boolean> {
    if (id === actorId)
      throw new BadRequestException('No puedes eliminar tu propia cuenta');

    const user = await this.findOne(id);
    try {
      await this.userRepository.remove(user);
      return true;
    } catch (error) {
      this.handleException(error);
    }
  }

  private persist(data: {
    email: string;
    password: string;
    fullName: string;
    roles: ValidRoles[];
  }): Promise<User> {
    const user = this.userRepository.create({
      ...data,
      password: this.hash(data.password),
    });
    return this.save(user);
  }

  private async save(user: User): Promise<User> {
    try {
      const saved = await this.userRepository.save(user);
      delete saved.password;
      return saved;
    } catch (error) {
      this.handleException(error);
    }
  }

  private hash(password: string): string {
    return bcrypt.hashSync(password, SALT_ROUNDS);
  }

  private buildAuthResponse(user: User): AuthResponse {
    const payload: JwtPayload = { id: user.id, email: user.email };
    return { user, token: this.jwtService.sign(payload) };
  }

  private handleException(error: any): never {
    if (error instanceof HttpException) throw error;

    this.logger.error(error);
    if (pgErrorCode(error) === '23505')
      throw new ConflictException('Ya existe un usuario con ese correo');
    if (pgErrorCode(error) === '23503')
      throw new ConflictException(
        'El usuario tiene proyectos o comentarios asociados',
      );
    throw new InternalServerErrorException(
      'Unexpected error, check server logs',
    );
  }
}
