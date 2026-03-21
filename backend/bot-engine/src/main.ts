import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from '@chatiro/utils';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalFilters(new AllExceptionsFilter());
  app.setGlobalPrefix('api/v1');
  app.enableCors({
    origin: ['http://localhost:3011'],
  });

  const port = process.env.BOT_ENGINE_PORT ?? 3030;
  await app.listen(port);
  console.log(`[Bot Engine] Running on http://localhost:${port}/api/v1`);
}
bootstrap();
