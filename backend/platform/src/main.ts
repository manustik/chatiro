import { config } from 'dotenv';
config({ path: '../../.env' });

import { initSentry } from '@chatiro/utils';
initSentry('platform');

import { AllExceptionsFilter, validateEnv } from '@chatiro/utils';
import { NestFactory } from '@nestjs/core';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';

validateEnv([
  'DATABASE_URL',
  'DIRECT_URL',
  'SUPABASE_URL',
  'OPENAI_API_KEY',
  'META_APP_SECRET',
  'META_WEBHOOK_VERIFY_TOKEN',
  'INTERNAL_API_SECRET',
]);

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { rawBody: true });

  app.useLogger(app.get(Logger));

  app.use(helmet());
  app.useGlobalFilters(new AllExceptionsFilter());
  app.setGlobalPrefix('api/v1');

  const corsOrigins = process.env.CORS_ORIGINS
    ? process.env.CORS_ORIGINS.split(',').map((o) => o.trim())
    : [
        'http://localhost:4200',
        'http://localhost:3020',
        'http://localhost:3030',
      ];

  app.enableCors({ origin: corsOrigins });

  app.enableShutdownHooks();

  const port = process.env.PLATFORM_PORT ?? 3011;
  await app.listen(port);
  console.log(`[Platform] Running on http://localhost:${port}/api/v1`);
}
bootstrap();
