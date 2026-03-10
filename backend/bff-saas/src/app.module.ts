import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma';
import { AuthModule } from './modules/auth';
import { TenantModule } from './modules/tenant';
import { WhatsAppBffModule } from './modules/whatsapp';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    TenantModule,
    WhatsAppBffModule,
  ],
})
export class AppModule {}
