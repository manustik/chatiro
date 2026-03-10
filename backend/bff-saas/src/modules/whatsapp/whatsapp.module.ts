import { Module } from '@nestjs/common';
import { AuthModule } from '../auth';
import { WhatsAppBffController } from './whatsapp.controller';

@Module({
  imports: [AuthModule],
  controllers: [WhatsAppBffController],
})
export class WhatsAppBffModule {}
