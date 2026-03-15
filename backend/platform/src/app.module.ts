import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma';
import { WhatsAppModule } from './modules/whatsapp';
import { KnowledgeModule } from './modules/knowledge';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    WhatsAppModule,
    KnowledgeModule,
  ],
})
export class AppModule {}
