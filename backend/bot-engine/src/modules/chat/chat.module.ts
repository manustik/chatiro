import { Module } from '@nestjs/common';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { AutomationRunnerService } from './automation-runner.service';

@Module({
  controllers: [ChatController],
  providers: [ChatService, AutomationRunnerService],
})
export class ChatModule {}
