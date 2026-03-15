import { Module } from '@nestjs/common';
import { AuthModule } from '../auth';
import { KnowledgeBffController } from './knowledge.controller';

@Module({
  imports: [AuthModule],
  controllers: [KnowledgeBffController],
})
export class KnowledgeBffModule {}
