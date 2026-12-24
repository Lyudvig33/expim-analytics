import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import {
  UnprocessableEntityException,
  ValidationError,
  ValidationPipe,
  VersioningType,
} from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ResponseInterceptor } from '@core/interceptors';
import { UnhandledExceptionFilter } from '@core/filters';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      exceptionFactory: (errors: ValidationError[] = []) =>
        new UnprocessableEntityException({
          message: 'ValidationError',
          errors: Object.fromEntries(
            errors.map((e) => [
              e.property,
              Object.keys(e.constraints ?? {}).join(','),
            ]),
          ),
        }),
    }),
  );
  app.useGlobalInterceptors(new ResponseInterceptor());
  app.useGlobalFilters(new UnhandledExceptionFilter());
  app.enableCors();

  const config = new DocumentBuilder()
    .setTitle('EXPIM analytics API')
    .setDescription('Inventory accounting, FIFO cost of goods and management analytics. Money is in kopecks (1/100 RUB).')
    .setVersion('1.0')
    .build();
  SwaggerModule.setup('/api/docs', app, SwaggerModule.createDocument(app, config));

  const port = process.env.API_PORT ?? 3000;
  await app.listen(port);
  console.log(`API: http://localhost:${port}/v1  ·  Swagger: http://localhost:${port}/api/docs`);
}
bootstrap();
