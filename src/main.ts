import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );
  // Solo los orígenes de CORS_ORIGIN (separados por coma) pueden llamar a la API desde un navegador.
  // Sin la variable, ningún origen cruzado queda permitido.
  const origins =
    process.env.CORS_ORIGIN?.split(',')
      .map((origin) => origin.trim())
      .filter(Boolean) ?? [];
  app.enableCors({ origin: origins.length > 0 ? origins : false });

  await app.listen(process.env.PORT ?? 9000);
}
void bootstrap();
