import { config } from 'dotenv';
config({ path: '../../.env' });

import { initSentry } from '@chatiro/utils';
initSentry('bff-saas');

import { AllExceptionsFilter, validateEnv } from '@chatiro/utils';
import { NestFactory } from '@nestjs/core';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';

validateEnv(['DATABASE_URL', 'SUPABASE_URL', 'SUPABASE_ANON_KEY']);

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { rawBody: true });

  app.useLogger(app.get(Logger));

  app.use(helmet());
  app.useGlobalFilters(new AllExceptionsFilter());
  app.setGlobalPrefix('api/v1');

  const corsOrigins = process.env.CORS_ORIGINS
    ? process.env.CORS_ORIGINS.split(',').map((o) => o.trim())
    : ['http://localhost:4200'];

  app.enableCors({
    origin: corsOrigins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  });

  app.enableShutdownHooks();

  const port = process.env.BFF_SAAS_PORT ?? 3020;
  await app.listen(port);
  console.log(`[BFF-SaaS] Running on http://localhost:${port}/api/v1`);
}
bootstrap();
