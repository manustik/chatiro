import { config } from 'dotenv';
config({ path: '../../.env' });

import { initSentry } from '@chatiro/utils';
initSentry('bot-engine');

import { AllExceptionsFilter, validateEnv } from '@chatiro/utils';
import { NestFactory } from '@nestjs/core';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';

validateEnv(['DATABASE_URL', 'SENTINEL_AI_URL', 'PLATFORM_URL']);

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useLogger(app.get(Logger));

  app.use(helmet());
  app.useGlobalFilters(new AllExceptionsFilter());
  app.setGlobalPrefix('api/v1');

  const corsOrigins = process.env.CORS_ORIGINS
    ? process.env.CORS_ORIGINS.split(',').map((o) => o.trim())
    : ['http://localhost:3011'];

  app.enableCors({ origin: corsOrigins });

  app.enableShutdownHooks();

  const port = process.env.BOT_ENGINE_PORT ?? 3030;
  await app.listen(port);
  console.log(`[Bot Engine] Running on http://localhost:${port}/api/v1`);
}
bootstrap();
