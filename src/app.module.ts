import { join } from 'path';
import { HttpException, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { ApolloServerPluginLandingPageLocalDefault } from '@apollo/server/plugin/landingPage/default';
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

/** Código estable por estado HTTP. Un estado que no está aquí se trata como error interno. */
const CODE_BY_STATUS: Record<number, string> = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHENTICATED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
};

/** Errores de la capa GraphQL (sintaxis, campos o argumentos inválidos). Son seguros de mostrar. */
const CLIENT_CODES = new Set([
  'GRAPHQL_PARSE_FAILED',
  'GRAPHQL_VALIDATION_FAILED',
  'BAD_USER_INPUT',
]);

/** Mensaje de una excepción HTTP. La validación entrega una lista; se une con "; ". */
function httpMessage(error: HttpException): string | undefined {
  const response: unknown = error.getResponse();
  const detail =
    typeof response === 'object' && response !== null && 'message' in response
      ? response.message
      : response;
  if (Array.isArray(detail)) return detail.join('; ');
  return typeof detail === 'string' ? detail : undefined;
}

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
      // Apagamos la página de Nest para usar el Sandbox de Apollo, accesible también en producción.
      playground: false,
      // Apollo Server 5 apaga la introspección en producción; el Sandbox la necesita para mostrar el esquema.
      introspection: true,
      plugins: [ApolloServerPluginLandingPageLocalDefault({ embed: true })],
      // Las trazas internas solo se muestran fuera de producción.
      includeStacktraceInErrorResponses: process.env.NODE_ENV !== 'production',
      formatError: (formatted, error) => {
        const { originalError } = error as { originalError?: unknown };
        if (originalError instanceof HttpException) {
          return {
            ...formatted,
            message: httpMessage(originalError) ?? formatted.message,
            extensions: {
              code:
                CODE_BY_STATUS[originalError.getStatus()] ??
                'INTERNAL_SERVER_ERROR',
            },
          };
        }
        if (CLIENT_CODES.has(String(formatted.extensions?.code))) {
          return formatted;
        }
        // Cualquier otro error no previsto no revela detalles internos.
        return {
          message: 'Error interno del servidor',
          extensions: { code: 'INTERNAL_SERVER_ERROR' },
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
