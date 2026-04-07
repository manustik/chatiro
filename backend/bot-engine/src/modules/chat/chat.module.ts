import { Module } from '@nestjs/common';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { AutomationRunnerService } from './automation-runner.service';
import { EmailNotificationService } from './email-notification.service';

@Module({
  controllers: [ChatController],
  providers: [ChatService, AutomationRunnerService, EmailNotificationService],
})
export class ChatModule {}
