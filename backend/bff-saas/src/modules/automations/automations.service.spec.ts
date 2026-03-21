import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { AutomationsService } from './automations.service';
import { PrismaService } from '../../prisma';

describe('AutomationsService', () => {
  let service: AutomationsService;
  let prisma: any;

  const mockTenant = {
    id: 'tenant-1',
    ownerId: 'user-1',
    plan: 'ENTERPRISE',
  };

  const mockAutomation = {
    id: 'auto-1',
    tenantId: 'tenant-1',
    name: 'Welcome new leads',
    triggerType: 'NEW_LEAD',
    triggerConfig: {},
    actionType: 'SEND_WHATSAPP',
    actionConfig: { message: 'Hola {{name}}!' },
    enabled: true,
    executionCount: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AutomationsService,
        {
          provide: PrismaService,
          useValue: {
            tenant: {
              findFirst: jest.fn(),
              findMany: jest.fn(),
            },
            automation: {
              findMany: jest.fn(),
              findFirst: jest.fn(),
              create: jest.fn(),
              update: jest.fn(),
              delete: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    service = module.get<AutomationsService>(AutomationsService);
    prisma = module.get(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create an automation for Enterprise tenant', async () => {
      prisma.tenant.findFirst.mockResolvedValue(mockTenant);
      prisma.tenant.findMany.mockResolvedValue([mockTenant]);
      prisma.automation.create.mockResolvedValue(mockAutomation);

      const result = await service.create('tenant-1', 'user-1', {
        name: 'Welcome new leads',
        triggerType: 'NEW_LEAD',
        triggerConfig: {},
        actionType: 'SEND_WHATSAPP',
        actionConfig: { message: 'Hola {{name}}!' },
      });

      expect(result).toEqual(mockAutomation);
      expect(prisma.automation.create).toHaveBeenCalledWith({
        data: {
          tenantId: 'tenant-1',
          name: 'Welcome new leads',
          triggerType: 'NEW_LEAD',
          triggerConfig: {},
          actionType: 'SEND_WHATSAPP',
          actionConfig: { message: 'Hola {{name}}!' },
        },
      });
    });

    it('should reject if owner max plan is below ENTERPRISE', async () => {
      prisma.tenant.findFirst.mockResolvedValue({
        ...mockTenant,
        plan: 'PROFESSIONAL',
      });
      prisma.tenant.findMany.mockResolvedValue([
        { plan: 'PROFESSIONAL' },
        { plan: 'STARTER' },
      ]);

      await expect(
        service.create('tenant-1', 'user-1', {
          name: 'Test',
          triggerType: 'NEW_LEAD',
          triggerConfig: {},
          actionType: 'SEND_WHATSAPP',
          actionConfig: {},
        }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should allow if another tenant of the same owner has ENTERPRISE', async () => {
      prisma.tenant.findFirst.mockResolvedValue({
        ...mockTenant,
        plan: 'FREE_TRIAL',
      });
      prisma.tenant.findMany.mockResolvedValue([
        { plan: 'FREE_TRIAL' },
        { plan: 'ENTERPRISE' },
      ]);
      prisma.automation.create.mockResolvedValue(mockAutomation);

      const result = await service.create('tenant-1', 'user-1', {
        name: 'Test',
        triggerType: 'NEW_LEAD',
        triggerConfig: {},
        actionType: 'SEND_WHATSAPP',
        actionConfig: {},
      });

      expect(result).toEqual(mockAutomation);
    });

    it('should reject if tenant not owned', async () => {
      prisma.tenant.findFirst.mockResolvedValue(null);

      await expect(
        service.create('tenant-1', 'user-2', {
          name: 'Test',
          triggerType: 'NEW_LEAD',
          triggerConfig: {},
          actionType: 'SEND_WHATSAPP',
          actionConfig: {},
        }),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('list', () => {
    it('should return automations for tenant', async () => {
      prisma.tenant.findFirst.mockResolvedValue(mockTenant);
      prisma.automation.findMany.mockResolvedValue([mockAutomation]);

      const result = await service.list('tenant-1', 'user-1');

      expect(result).toEqual([mockAutomation]);
      expect(prisma.automation.findMany).toHaveBeenCalledWith({
        where: { tenantId: 'tenant-1' },
        orderBy: { createdAt: 'desc' },
        take: 50,
      });
    });
  });

  describe('update', () => {
    it('should toggle enabled status', async () => {
      prisma.tenant.findFirst.mockResolvedValue(mockTenant);
      prisma.automation.findFirst.mockResolvedValue(mockAutomation);
      prisma.automation.update.mockResolvedValue({
        ...mockAutomation,
        enabled: false,
      });

      const result = await service.update('tenant-1', 'user-1', 'auto-1', {
        enabled: false,
      });

      expect(result.enabled).toBe(false);
      expect(prisma.automation.update).toHaveBeenCalledWith({
        where: { id: 'auto-1' },
        data: { enabled: false },
      });
    });

    it('should reject if automation not found', async () => {
      prisma.tenant.findFirst.mockResolvedValue(mockTenant);
      prisma.automation.findFirst.mockResolvedValue(null);

      await expect(
        service.update('tenant-1', 'user-1', 'auto-1', { enabled: false }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('should delete an automation', async () => {
      prisma.tenant.findFirst.mockResolvedValue(mockTenant);
      prisma.automation.findFirst.mockResolvedValue(mockAutomation);
      prisma.automation.delete.mockResolvedValue(mockAutomation);

      await service.remove('tenant-1', 'user-1', 'auto-1');

      expect(prisma.automation.delete).toHaveBeenCalledWith({
        where: { id: 'auto-1' },
      });
    });

    it('should reject if automation not found', async () => {
      prisma.tenant.findFirst.mockResolvedValue(mockTenant);
      prisma.automation.findFirst.mockResolvedValue(null);

      await expect(
        service.remove('tenant-1', 'user-1', 'auto-1'),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
