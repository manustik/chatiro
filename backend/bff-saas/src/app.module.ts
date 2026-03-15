import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma';
import { AuthModule } from './modules/auth';
import { TenantModule } from './modules/tenant';
import { WhatsAppBffModule } from './modules/whatsapp';
import { KnowledgeBffModule } from './modules/knowledge';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    TenantModule,
    WhatsAppBffModule,
    KnowledgeBffModule,
  ],
})
export class AppModule {}
