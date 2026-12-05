import { ParseUUIDPipe } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { Auth } from '../user/decorators/auth.decorator';
import { GetUser } from '../user/decorators/get-user.decorator';
import { User } from '../user/entities/user.entity';
import { ValidRoles } from '../user/enums/valid-roles.enum';
import { PaginationInput } from '../common/dto/pagination.input';
import { AssignStudentsInput } from './dto/assign-students.input';
import { BulkCreateProgramInput } from './dto/bulk-create-program.input';
import { CreateProgramInput } from './dto/create-program.input';
import { Program } from './entities/program.entity';
import { ProgramService } from './program.service';

@Resolver('Program')
export class ProgramResolver {
  constructor(private readonly programService: ProgramService) {}

  @Query(() => [Program], {
    name: 'programs',
    description: 'Programas paginados, por nombre.',
  })
  @Auth()
  programs(@Args('paginationInput') paginationInput: PaginationInput) {
    return this.programService.findAll(paginationInput);
  }

  @Query(() => Program, {
    name: 'program',
    description: 'Un programa por id, con sus estudiantes.',
  })
  @Auth()
  program(@Args('id', { type: () => ID }, ParseUUIDPipe) id: string) {
    return this.programService.findOne(id);
  }

  @Mutation(() => Program, {
    name: 'createProgram',
    description: 'Solo administradores.',
  })
  @Auth(ValidRoles.admin)
  createProgram(
    @Args('createProgramInput') createProgramInput: CreateProgramInput,
    @GetUser() user: User,
  ) {
    return this.programService.create(createProgramInput, user);
  }

  @Mutation(() => [Program], {
    name: 'bulkCreatePrograms',
    description: 'Solo administradores. Todo o nada.',
  })
  @Auth(ValidRoles.admin)
  bulkCreatePrograms(
    @Args('bulkCreateProgramInput')
    bulkCreateProgramInput: BulkCreateProgramInput,
    @GetUser() user: User,
  ) {
    return this.programService.bulkCreate(bulkCreateProgramInput, user);
  }

  @Mutation(() => Program, {
    name: 'assignStudents',
    description:
      'Solo administradores. Conserva los estudiantes que ya tiene el programa.',
  })
  @Auth(ValidRoles.admin)
  assignStudents(
    @Args('id', { type: () => ID }, ParseUUIDPipe) id: string,
    @Args('assignStudentsInput') assignStudentsInput: AssignStudentsInput,
  ) {
    return this.programService.assignStudents(id, assignStudentsInput);
  }
}
