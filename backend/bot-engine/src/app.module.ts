import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HealthModule } from './health';
import { ChatModule } from './modules/chat';
import { PrismaModule } from './prisma';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '../../.env' }),
    PrismaModule,
    ChatModule,
    HealthModule,
  ],
})
export class AppModule {}
