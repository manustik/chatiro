import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from '@chatiro/utils';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalFilters(new AllExceptionsFilter());
  app.setGlobalPrefix('api/v1');
  app.enableCors({
    origin: [
      'http://localhost:4200',
      'http://localhost:3020',
      'http://localhost:3030',
    ],
  });

  const port = process.env.PLATFORM_PORT ?? 3011;
  await app.listen(port);
  console.log(`[Platform] Running on http://localhost:${port}/api/v1`);
}
bootstrap();
