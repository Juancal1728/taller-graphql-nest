import { join } from 'path';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { StudentModule } from './student/student.module';
import { UserModule } from './user/user.module';
import { SeedModule } from './seed/seed.module';
import { ClubModule } from './club/club.module';
import { ProgramModule } from './program/program.module';
import { CommentModule } from './comment/comment.module';
import { ReactionModule } from './reaction/reaction.module';
import { CatalogModule } from './catalog/catalog.module';
import { FridgeModule } from './fridge/fridge.module';
import { MealPlanModule } from './meal-plan/meal-plan.module';

@Module({
  imports: [
    ConfigModule.forRoot(),
    TypeOrmModule.forRoot({
      type: 'postgres',
      // En Render llega DATABASE_URL; en local, las variables sueltas del .env
      ...(process.env.DATABASE_URL
        ? { url: process.env.DATABASE_URL }
        : {
            host: process.env.DB_HOST,
            port: +process.env.DB_PORT!,
            database: process.env.DB_NAME,
            username: process.env.DB_USERNAME,
            password: process.env.DB_PASSWORD,
          }),
      // Render exige SSL para conexiones externas; en local queda apagado
      ssl:
        process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
      autoLoadEntities: true,
      // Crea o ajusta las tablas al arrancar. DB_SYNC=false lo apaga cuando haya migraciones.
      synchronize: process.env.DB_SYNC !== 'false',
    }),
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      // El esquema se genera desde los decoradores y queda versionado para revisión.
      autoSchemaFile: join(process.cwd(), 'src', 'schema.gql'),
      sortSchema: true,
      context: ({ req }: { req: unknown }) => ({ req }),
      // Errores de validación y HTTP llegan con su mensaje real y un código estable en extensions.
      formatError: (formatted, error) => {
        const { originalError } = error as {
          originalError?: {
            message?: unknown;
            response?: { message?: unknown };
          };
        };
        const detail =
          originalError?.response?.message ?? originalError?.message;
        return {
          ...formatted,
          message: Array.isArray(detail)
            ? detail.join('; ')
            : formatted.message,
          extensions: {
            ...formatted.extensions,
            code: formatted.extensions?.code ?? 'INTERNAL_SERVER_ERROR',
          },
        };
      },
    }),
    StudentModule,
    UserModule,
    SeedModule,
    ProgramModule,
    ClubModule,
    CommentModule,
    ReactionModule,
    CatalogModule,
    FridgeModule,
    MealPlanModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
