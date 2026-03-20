import { Test, TestingModule } from '@nestjs/testing';
import { MeteringService } from './metering.service';
import { PrismaService } from '../../prisma';

describe('MeteringService', () => {
  let service: MeteringService;
  let prisma: jest.Mocked<PrismaService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MeteringService,
        {
          provide: PrismaService,
          useValue: {
            tenant: {
              findMany: jest.fn(),
              updateMany: jest.fn(),
            },
            usageRecord: {
              upsert: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    service = module.get<MeteringService>(MeteringService);
    prisma = module.get(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('resetMonthlyUsage', () => {
    it('should archive usage and reset counters for tenants with usage', async () => {
      const tenants = [
        { id: 'tenant-1', messagesUsed: 42 },
        { id: 'tenant-2', messagesUsed: 150 },
      ];

      (prisma.tenant.findMany as jest.Mock).mockResolvedValue(tenants);
      (prisma.usageRecord.upsert as jest.Mock).mockResolvedValue({});
      (prisma.tenant.updateMany as jest.Mock).mockResolvedValue({ count: 2 });

      await service.resetMonthlyUsage();

      // Should query tenants with usage > 0
      expect(prisma.tenant.findMany).toHaveBeenCalledWith({
        where: { messagesUsed: { gt: 0 } },
        select: { id: true, messagesUsed: true },
      });

      // Should archive each tenant
      expect(prisma.usageRecord.upsert).toHaveBeenCalledTimes(2);
      expect(prisma.usageRecord.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          create: expect.objectContaining({
            tenantId: 'tenant-1',
            messages: 42,
          }),
        }),
      );
      expect(prisma.usageRecord.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          create: expect.objectContaining({
            tenantId: 'tenant-2',
            messages: 150,
          }),
        }),
      );

      // Should reset all counters
      expect(prisma.tenant.updateMany).toHaveBeenCalledWith({
        where: { messagesUsed: { gt: 0 } },
        data: { messagesUsed: 0 },
      });
    });

    it('should do nothing if no tenants have usage', async () => {
      (prisma.tenant.findMany as jest.Mock).mockResolvedValue([]);

      await service.resetMonthlyUsage();

      expect(prisma.usageRecord.upsert).not.toHaveBeenCalled();
      expect(prisma.tenant.updateMany).not.toHaveBeenCalled();
    });
  });
});
