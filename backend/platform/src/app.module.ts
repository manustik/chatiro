import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { HealthModule } from './health';
import { KnowledgeModule } from './modules/knowledge';
import { MeteringModule } from './modules/metering';
import { WhatsAppModule } from './modules/whatsapp';
import { PrismaModule } from './prisma';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '../../.env' }),
    ScheduleModule.forRoot(),
    PrismaModule,
    WhatsAppModule,
    KnowledgeModule,
    MeteringModule,
    HealthModule,
  ],
})
export class AppModule {}
