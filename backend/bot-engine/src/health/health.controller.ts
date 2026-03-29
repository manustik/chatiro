import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../prisma';

@Controller('health')
export class HealthController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async check() {
    const dbOk = await this.prisma.$queryRaw`SELECT 1`
      .then(() => true)
      .catch(() => false);
    return {
      status: dbOk ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      service: 'bot-engine',
      db: dbOk ? 'connected' : 'disconnected',
    };
  }

  @Get('liveness')
  liveness() {
    return { status: 'ok' };
  }
}
