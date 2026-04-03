import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';
import { PrismaModule } from './prisma';
import { AuthModule } from './modules/auth';
import { TenantModule } from './modules/tenant';
import { WhatsAppBffModule } from './modules/whatsapp';
import { KnowledgeBffModule } from './modules/knowledge';
import { CrmModule } from './modules/crm';
import { AnalyticsModule } from './modules/analytics';
import { InboxModule } from './modules/inbox';
import { BillingModule } from './modules/billing';
import { CampaignsModule } from './modules/campaigns';
import { AutomationsModule } from './modules/automations';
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
    PrismaModule,
    AuthModule,
    TenantModule,
    WhatsAppBffModule,
    KnowledgeBffModule,
    CrmModule,
    AnalyticsModule,
    InboxModule,
    BillingModule,
    CampaignsModule,
    AutomationsModule,
    HealthModule,
  ],
})
export class AppModule {}
