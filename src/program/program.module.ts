import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserModule } from '../user/user.module';
import { Program } from './entities/program.entity';
import { ProgramResolver } from './program.resolver';
import { ProgramService } from './program.service';

@Module({
  imports: [TypeOrmModule.forFeature([Program]), UserModule],
  providers: [ProgramService, ProgramResolver],
})
export class ProgramModule {}
