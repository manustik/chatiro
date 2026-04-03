import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { LoggerModule } from 'nestjs-pino';
import { PrismaModule } from './prisma';
import { WhatsAppModule } from './modules/whatsapp';
import { KnowledgeModule } from './modules/knowledge';
import { MeteringModule } from './modules/metering';
import { EmailModule } from './modules/email';
import { HealthModule } from './health';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '../../.env' }),
    LoggerModule.forRoot({
      pinoHttp: {
        transport:
          process.env.NODE_ENV !== 'production'
            ? { target: 'pino-pretty', options: { colorize: true, singleLine: true } }
            : undefined,
        level: process.env.LOG_LEVEL || 'info',
        autoLogging: false,
      },
    }),
    ScheduleModule.forRoot(),
    PrismaModule,
    WhatsAppModule,
    KnowledgeModule,
    MeteringModule,
    EmailModule,
    HealthModule,
  ],
})
export class AppModule {}
