import { Field, ID, Int, ObjectType } from '@nestjs/graphql';
import {
  BeforeInsert,
  BeforeUpdate,
  Column,
  Entity,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Club } from '../../club/entities/club.entity';
import { Program } from '../../program/entities/program.entity';
import { Gender } from '../enums/gender.enum';
import { Grade } from './grade.entity';

@ObjectType({ description: 'Estudiante con sus calificaciones' })
@Entity()
export class Student {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field()
  @Column('text')
  name: string;

  @Field(() => Int, { nullable: true })
  @Column({ type: 'int', nullable: true })
  age: number;

  @Field()
  @Column({ type: 'text', unique: true })
  email: string;

  @Field()
  @Column('boolean')
  isActive: boolean;

  @Field(() => Gender)
  @Column('text')
  gender: Gender;

  @Field(() => [String])
  @Column({ type: 'text', array: true })
  favoriteSubjects: string[];

  @Field()
  @Column('text')
  nickname: string;

  @Field(() => [Grade])
  @OneToMany(() => Grade, (grade) => grade.student, {
    cascade: true,
    eager: true,
  })
  grades?: Grade[];

  @ManyToOne(() => Program, (program) => program.students, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  program?: Program;

  @ManyToOne(() => Club, (club) => club.members, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  club?: Club;

  /**
   * El apodo se deriva del nombre y la edad, nunca del apodo anterior:
   * así un update no vuelve a agregar la edad (en la versión REST se duplicaba).
   */
  @BeforeInsert()
  @BeforeUpdate()
  buildNickname(): void {
    this.nickname = `${this.name.toLowerCase().replaceAll(' ', '_')}${this.age}`;
  }
}
