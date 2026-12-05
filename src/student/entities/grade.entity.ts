import { Field, ID, Int, ObjectType } from '@nestjs/graphql';
import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Student } from './student.entity';

/** Tabla `grades` (se conserva el nombre de la tabla de la versión REST). */
@ObjectType({ description: 'Calificación de un estudiante en una materia' })
@Entity('grades')
export class Grade {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field()
  @Column('text')
  subject: string;

  @Field(() => Int)
  @Column('int')
  grade: number;

  @ManyToOne(() => Student, (student) => student.grades, {
    onDelete: 'CASCADE',
  })
  student?: Student;
}
