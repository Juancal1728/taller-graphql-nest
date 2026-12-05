import { Field, ID, Int, ObjectType } from '@nestjs/graphql';
import {
  Column,
  Entity,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Student } from '../../student/entities/student.entity';
import { User } from '../../user/entities/user.entity';

/** `students` solo llega en el detalle (query `program`); en la lista viene vacío. */
@ObjectType({ description: 'Programa académico' })
@Entity()
export class Program {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field()
  @Column({ type: 'text', unique: true })
  name: string;

  @Field()
  @Column({ type: 'text', unique: true })
  code: string;

  @Field(() => Int)
  @Column('int')
  credits: number;

  @Field(() => [Student], {
    nullable: true,
    description: 'Solo en el detalle de un programa',
  })
  @OneToMany(() => Student, (student) => student.program)
  students?: Student[];

  @Field(() => User, { nullable: true })
  @ManyToOne(() => User, { nullable: true })
  createdBy?: User;
}
