import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Program } from '../program/entities/program.entity';
import { Club } from '../club/entities/club.entity';
import { Student } from '../student/entities/student.entity';
import { User } from '../user/entities/user.entity';
import { StudentModule } from '../student/student.module';
import { UserModule } from '../user/user.module';
import { CatalogModule } from '../catalog/catalog.module';
import { SeedResolver } from './seed.resolver';
import { SeedService } from './seed.service';

@Module({
  imports: [
    StudentModule,
    UserModule,
    CatalogModule,
    TypeOrmModule.forFeature([Program, Club, Student, User]),
  ],
  providers: [SeedService, SeedResolver],
})
export class SeedModule {}
