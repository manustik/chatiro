import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { ForbiddenException, NotFoundException, BadRequestException } from '@nestjs/common';
import { CampaignsService } from './campaigns.service';
import { PrismaService } from '../../prisma';

describe('CampaignsService', () => {
  let service: CampaignsService;
  let prisma: any;

  const mockTenant = {
    id: 'tenant-1',
    ownerId: 'user-1',
    plan: 'PROFESSIONAL',
    whatsappConnected: true,
  };

  const mockCampaign = {
    id: 'campaign-1',
    tenantId: 'tenant-1',
    name: 'Test Campaign',
    message: 'Hello!',
    status: 'DRAFT',
    recipientCount: 0,
    sentCount: 0,
    failedCount: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CampaignsService,
        {
          provide: PrismaService,
          useValue: {
            tenant: {
              findFirst: jest.fn(),
            },
            campaign: {
              findMany: jest.fn(),
              findFirst: jest.fn(),
              findUnique: jest.fn(),
              create: jest.fn(),
              update: jest.fn(),
              delete: jest.fn(),
            },
            campaignMessage: {
              create: jest.fn(),
            },
            whatsAppConversation: {
              findMany: jest.fn(),
            },
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              if (key === 'PLATFORM_URL') return 'http://localhost:3011';
              return undefined;
            }),
          },
        },
      ],
    }).compile();

    service = module.get<CampaignsService>(CampaignsService);
    prisma = module.get(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a draft campaign', async () => {
      prisma.tenant.findFirst.mockResolvedValue(mockTenant);
      prisma.campaign.create.mockResolvedValue(mockCampaign);

      const result = await service.create('tenant-1', 'user-1', {
        name: 'Test Campaign',
        message: 'Hello!',
      });

      expect(result).toEqual(mockCampaign);
      expect(prisma.campaign.create).toHaveBeenCalledWith({
        data: {
          tenantId: 'tenant-1',
          name: 'Test Campaign',
          message: 'Hello!',
        },
      });
    });

    it('should reject if plan is below PROFESSIONAL', async () => {
      prisma.tenant.findFirst.mockResolvedValue({
        ...mockTenant,
        plan: 'STARTER',
      });

      await expect(
        service.create('tenant-1', 'user-1', {
          name: 'Test',
          message: 'Hi',
        }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should reject if tenant not owned', async () => {
      prisma.tenant.findFirst.mockResolvedValue(null);

      await expect(
        service.create('tenant-1', 'user-2', {
          name: 'Test',
          message: 'Hi',
        }),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('list', () => {
    it('should return campaigns for tenant', async () => {
      prisma.tenant.findFirst.mockResolvedValue(mockTenant);
      prisma.campaign.findMany.mockResolvedValue([mockCampaign]);

      const result = await service.list('tenant-1', 'user-1');

      expect(result).toEqual([mockCampaign]);
      expect(prisma.campaign.findMany).toHaveBeenCalledWith({
        where: { tenantId: 'tenant-1' },
        orderBy: { createdAt: 'desc' },
        take: 50,
      });
    });
  });

  describe('send', () => {
    it('should reject if WhatsApp not connected', async () => {
      prisma.tenant.findFirst.mockResolvedValue({
        ...mockTenant,
        whatsappConnected: false,
      });

      await expect(
        service.send('tenant-1', 'user-1', 'campaign-1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject if campaign not in DRAFT', async () => {
      prisma.tenant.findFirst.mockResolvedValue(mockTenant);
      prisma.campaign.findFirst.mockResolvedValue(null);

      await expect(
        service.send('tenant-1', 'user-1', 'campaign-1'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should reject if no contacts', async () => {
      prisma.tenant.findFirst.mockResolvedValue(mockTenant);
      prisma.campaign.findFirst.mockResolvedValue(mockCampaign);
      prisma.whatsAppConversation.findMany.mockResolvedValue([]);

      await expect(
        service.send('tenant-1', 'user-1', 'campaign-1'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('remove', () => {
    it('should delete a draft campaign', async () => {
      prisma.tenant.findFirst.mockResolvedValue(mockTenant);
      prisma.campaign.findFirst.mockResolvedValue(mockCampaign);
      prisma.campaign.delete.mockResolvedValue(mockCampaign);

      await service.remove('tenant-1', 'user-1', 'campaign-1');

      expect(prisma.campaign.delete).toHaveBeenCalledWith({
        where: { id: 'campaign-1' },
      });
    });

    it('should reject deleting non-draft campaign', async () => {
      prisma.tenant.findFirst.mockResolvedValue(mockTenant);
      prisma.campaign.findFirst.mockResolvedValue({
        ...mockCampaign,
        status: 'SENT',
      });

      await expect(
        service.remove('tenant-1', 'user-1', 'campaign-1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject if campaign not found', async () => {
      prisma.tenant.findFirst.mockResolvedValue(mockTenant);
      prisma.campaign.findFirst.mockResolvedValue(null);

      await expect(
        service.remove('tenant-1', 'user-1', 'campaign-1'),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
