import { Module } from '@nestjs/common';
import { AuthModule } from '../auth';
import { TenantModule } from '../tenant';
import { KnowledgeBffController } from './knowledge.controller';

@Module({
  imports: [AuthModule, TenantModule],
  controllers: [KnowledgeBffController],
})
export class KnowledgeBffModule {}
