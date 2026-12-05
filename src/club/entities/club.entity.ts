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

/** Proyecto (club): tiene un dueño (createdBy) que puede editarlo y borrarlo. */
@ObjectType({ description: 'Proyecto (club) con su dueño' })
@Entity()
export class Club {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field()
  @Column({ type: 'text', unique: true })
  name: string;

  @Field({ nullable: true })
  @Column({ type: 'text', nullable: true })
  description?: string;

  @Field(() => Int)
  @Column('int')
  maxMembers: number;

  // Solo se carga en el detalle del proyecto (findOne), no en la lista paginada
  @Field(() => [Student], {
    nullable: true,
    description: 'Estudiantes del proyecto',
  })
  @OneToMany(() => Student, (student) => student.club)
  members?: Student[];

  @Field(() => User, { nullable: true })
  @ManyToOne(() => User, { nullable: true })
  createdBy?: User;
}
