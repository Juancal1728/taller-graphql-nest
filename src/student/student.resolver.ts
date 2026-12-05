import { ParseUUIDPipe } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { Auth } from '../user/decorators/auth.decorator';
import { ValidRoles } from '../user/enums/valid-roles.enum';
import { PaginationInput } from '../common/dto/pagination.input';
import { CreateStudentInput } from './dto/create-student.input';
import { UpdateStudentInput } from './dto/update-student.input';
import { Student } from './entities/student.entity';
import { StudentService } from './student.service';

@Resolver('Student')
export class StudentResolver {
  constructor(private readonly studentService: StudentService) {}

  @Query(() => [Student], {
    name: 'students',
    description: 'Estudiantes paginados, por nombre.',
  })
  @Auth()
  students(@Args('paginationInput') paginationInput: PaginationInput) {
    return this.studentService.findAll(paginationInput);
  }

  @Query(() => Student, {
    name: 'student',
    description: 'Por id (UUID), nombre o apodo.',
  })
  @Auth()
  student(@Args('term') term: string) {
    return this.studentService.findOne(term);
  }

  @Mutation(() => Student, {
    name: 'createStudent',
    description: 'Solo docentes (rol teacher).',
  })
  @Auth(ValidRoles.teacher)
  createStudent(
    @Args('createStudentInput') createStudentInput: CreateStudentInput,
  ) {
    return this.studentService.create(createStudentInput);
  }

  @Mutation(() => Student, {
    name: 'updateStudent',
    description:
      'Cualquier usuario autenticado. Si llegan grades, reemplazan las anteriores.',
  })
  @Auth()
  updateStudent(
    @Args('id', { type: () => ID }, ParseUUIDPipe) id: string,
    @Args('updateStudentInput') updateStudentInput: UpdateStudentInput,
  ) {
    return this.studentService.update(id, updateStudentInput);
  }

  @Mutation(() => Boolean, {
    name: 'removeStudent',
    description: 'Solo administradores.',
  })
  @Auth(ValidRoles.admin)
  removeStudent(@Args('id', { type: () => ID }, ParseUUIDPipe) id: string) {
    return this.studentService.remove(id);
  }
}
