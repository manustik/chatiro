import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { PrismaModule } from './prisma';
import { WhatsAppModule } from './modules/whatsapp';
import { KnowledgeModule } from './modules/knowledge';
import { MeteringModule } from './modules/metering';
import { HealthModule } from './health';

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
