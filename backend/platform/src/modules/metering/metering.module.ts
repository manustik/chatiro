import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma';
import { MeteringService } from './metering.service';

@Module({
  imports: [PrismaModule],
  providers: [MeteringService],
  exports: [MeteringService],
})
export class MeteringModule {}
