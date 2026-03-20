import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { ForbiddenException } from '@nestjs/common';
import { CrmController } from './crm.controller';
import { PrismaService } from '../../prisma';
import { SupabaseGuard } from '../auth';

describe('CrmController', () => {
  let controller: CrmController;
  let prisma: jest.Mocked<PrismaService>;

  const userId = 'user-1';
  const tenantId = 'tenant-1';
  const tenant = { id: tenantId, ownerId: userId };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CrmController],
      providers: [
        {
          provide: PrismaService,
          useValue: {
            tenant: { findFirst: jest.fn() },
            whatsAppConversation: { findMany: jest.fn() },
            lead: { findMany: jest.fn(), groupBy: jest.fn(), findFirst: jest.fn(), update: jest.fn() },
            appointment: { findMany: jest.fn(), groupBy: jest.fn(), findFirst: jest.fn(), update: jest.fn() },
          },
        },
        {
          provide: ConfigService,
          useValue: { getOrThrow: jest.fn(() => 'http://localhost') },
        },
      ],
    })
      .overrideGuard(SupabaseGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<CrmController>(CrmController);
    prisma = module.get(PrismaService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getContacts', () => {
    it('should throw if not owned', async () => {
      (prisma.tenant.findFirst as jest.Mock).mockResolvedValue(null);

      await expect(controller.getContacts(tenantId, 'other-user')).rejects.toThrow(ForbiddenException);
    });

    it('should return contacts with leads and appointments counts', async () => {
      (prisma.tenant.findFirst as jest.Mock).mockResolvedValue(tenant);
      (prisma.whatsAppConversation.findMany as jest.Mock).mockResolvedValue([
        {
          id: BigInt(1),
          contactName: 'Juan',
          phoneNumber: '34600111222',
          lastMessageAt: new Date(),
          status: 'open',
          handedOffToAgent: false,
          _count: { messages: 15 },
        },
      ]);
      (prisma.lead.groupBy as jest.Mock).mockResolvedValue([
        { phone: '34600111222', _count: 2 },
      ]);
      (prisma.appointment.groupBy as jest.Mock).mockResolvedValue([
        { phone: '34600111222', _count: 1 },
      ]);

      const result = await controller.getContacts(tenantId, userId);

      expect(result.contacts).toHaveLength(1);
      expect(result.contacts[0].id).toBe('1');
      expect(result.contacts[0].name).toBe('Juan');
      expect(result.contacts[0].totalMessages).toBe(15);
      expect(result.contacts[0].leadsCount).toBe(2);
      expect(result.contacts[0].appointmentsCount).toBe(1);
      expect(result.total).toBe(1);
    });

    it('should filter contacts by search', async () => {
      (prisma.tenant.findFirst as jest.Mock).mockResolvedValue(tenant);
      (prisma.whatsAppConversation.findMany as jest.Mock).mockResolvedValue([]);
      (prisma.lead.groupBy as jest.Mock).mockResolvedValue([]);
      (prisma.appointment.groupBy as jest.Mock).mockResolvedValue([]);

      await controller.getContacts(tenantId, userId, 'Juan');

      expect(prisma.whatsAppConversation.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.arrayContaining([
              expect.objectContaining({ contactName: expect.objectContaining({ contains: 'Juan' }) }),
            ]),
          }),
        }),
      );
    });
  });
});
