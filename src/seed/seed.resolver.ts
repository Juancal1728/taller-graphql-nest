import { Mutation, Resolver } from '@nestjs/graphql';
import { Auth } from '../user/decorators/auth.decorator';
import { ValidRoles } from '../user/enums/valid-roles.enum';
import { SeedService } from './seed.service';

@Resolver()
export class SeedResolver {
  constructor(private readonly seedService: SeedService) {}

  @Mutation(() => String, {
    name: 'runSeed',
    description:
      'Borra estudiantes, programas y proyectos y vuelve a insertar los datos iniciales. Solo superadmin.',
  })
  @Auth(ValidRoles.superadmin)
  runSeed() {
    return this.seedService.runSeed();
  }
}
