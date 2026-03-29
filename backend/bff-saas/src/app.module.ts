import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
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
