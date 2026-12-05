import { InputType, PartialType } from '@nestjs/graphql';
import { CreateStudentInput } from './create-student.input';

/** Todos opcionales: solo cambia lo que llega. Si llegan grades, reemplazan las anteriores. */
@InputType()
export class UpdateStudentInput extends PartialType(CreateStudentInput) {}
