import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HealthModule } from './health';
import { AnalyticsModule } from './modules/analytics';
import { AuthModule } from './modules/auth';
import { AutomationsModule } from './modules/automations';
import { BillingModule } from './modules/billing';
import { CampaignsModule } from './modules/campaigns';
import { CrmModule } from './modules/crm';
import { InboxModule } from './modules/inbox';
import { KnowledgeBffModule } from './modules/knowledge';
import { TenantModule } from './modules/tenant';
import { WhatsAppBffModule } from './modules/whatsapp';
import { PrismaModule } from './prisma';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '../../.env' }),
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
