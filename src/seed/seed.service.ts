import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import bcrypt from 'bcrypt';
import { StudentService } from '../student/student.service';
import { Student } from '../student/entities/student.entity';
import { Gender } from '../student/enums/gender.enum';
import { Program } from '../program/entities/program.entity';
import { Club } from '../club/entities/club.entity';
import { User } from '../user/entities/user.entity';
import { CatalogService } from '../catalog/catalog.service';
import { initialData } from './data/seed-student.data';
import { seedClubs, seedPrograms, seedUsers } from './data/seed-catalog.data';

@Injectable()
export class SeedService {
  constructor(
    private readonly studentService: StudentService,
    @InjectRepository(Student)
    private readonly studentRepository: Repository<Student>,
    @InjectRepository(Program)
    private readonly programRepository: Repository<Program>,
    @InjectRepository(Club)
    private readonly clubRepository: Repository<Club>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly catalogService: CatalogService,
  ) {}

  async runSeed(): Promise<string> {
    // Students go first because they reference programs and clubs
    await this.studentService.removeAll();
    await this.programRepository.createQueryBuilder().delete().execute();
    await this.clubRepository.createQueryBuilder().delete().execute();

    await this.insertUsers();
    await this.insertStudents();
    await this.insertCatalog();
    // El catálogo es idempotente: no se borra en cada seed
    await this.catalogService.seed();
    return 'SEED EXECUTED';
  }

  private async insertUsers() {
    for (const { password, ...details } of seedUsers) {
      const existing = await this.userRepository.findOneBy({
        email: details.email,
      });
      const user = this.userRepository.create({
        ...existing,
        ...details,
        password: bcrypt.hashSync(password, 10),
      });
      await this.userRepository.save(user);
    }
  }

  private async insertStudents() {
    for (const student of initialData.students) {
      await this.studentService.create({
        ...student,
        gender: student.gender as Gender,
      });
    }
  }

  private async insertCatalog() {
    const admin = await this.userRepository.findOneByOrFail({
      email: seedUsers[0].email,
    });
    const programs = await this.programRepository.save(
      seedPrograms.map((program) =>
        this.programRepository.create({ ...program, createdBy: admin }),
      ),
    );
    const clubs = await this.clubRepository.save(
      seedClubs.map((club) =>
        this.clubRepository.create({ ...club, createdBy: admin }),
      ),
    );

    // Give the first programs and clubs a few students; the rest stay empty
    const students = await this.studentRepository.find({
      order: { email: 'ASC' },
    });
    for (const [index, student] of students.slice(0, 15).entries()) {
      await this.studentRepository.update(
        { id: student.id },
        {
          program: { id: programs[index % 5].id },
          club: { id: clubs[index % 4].id },
        },
      );
    }
  }
}
