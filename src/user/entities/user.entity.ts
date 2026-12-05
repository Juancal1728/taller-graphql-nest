import { Field, ID, Int, ObjectType } from '@nestjs/graphql';
import {
  BeforeInsert,
  BeforeUpdate,
  Column,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { ValidRoles } from '../enums/valid-roles.enum';

@ObjectType({ description: 'Usuario del sistema' })
@Entity()
export class User {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field()
  @Column({ type: 'text', unique: true })
  email: string;

  // Sin @Field y con select: false: el hash de la contraseña nunca sale por GraphQL ni por consultas normales.
  @Column({ type: 'text', select: false })
  password?: string;

  @Field()
  @Column({ type: 'text' })
  fullName: string;

  @Field()
  @Column('bool', { default: true })
  isActive: boolean;

  @Field(() => [ValidRoles])
  @Column({ type: 'text', array: true, default: [ValidRoles.user] })
  roles: ValidRoles[];

  // Metas diarias. Se usan para armar el plan semanal; sin ellas no hay plan.
  @Field(() => Int, {
    nullable: true,
    description: 'Meta diaria de calorías (kcal)',
  })
  @Column({ type: 'int', nullable: true })
  dailyCalories: number | null;

  @Field(() => Int, {
    nullable: true,
    description: 'Meta diaria de proteína (g)',
  })
  @Column({ type: 'int', nullable: true })
  dailyProtein: number | null;

  @Field(() => Int, {
    nullable: true,
    description: 'Meta diaria de carbohidratos (g)',
  })
  @Column({ type: 'int', nullable: true })
  dailyCarbs: number | null;

  @Field(() => Int, {
    nullable: true,
    description: 'Meta diaria de grasas (g)',
  })
  @Column({ type: 'int', nullable: true })
  dailyFat: number | null;

  @BeforeInsert()
  @BeforeUpdate()
  checkEmailBeforeChanges() {
    this.email = this.email.toLowerCase().trim();
  }
}
