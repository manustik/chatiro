import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { ForbiddenException } from '@nestjs/common';
import { KnowledgeBffController } from './knowledge.controller';
import { PrismaService } from '../../prisma';
import { TenantService } from '../tenant';
import { SupabaseGuard } from '../auth';

const mockFetch = jest.fn();
global.fetch = mockFetch;

describe('KnowledgeBffController', () => {
  let controller: KnowledgeBffController;
  let prisma: jest.Mocked<PrismaService>;

  const userId = 'user-1';
  const tenantId = 'tenant-1';
  const tenant = { id: tenantId, ownerId: userId, plan: 'FREE_TRIAL' };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [KnowledgeBffController],
      providers: [
        {
          provide: PrismaService,
          useValue: {
            tenant: { findFirst: jest.fn() },
          },
        },
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: jest.fn(() => 'http://localhost:3011'),
          },
        },
        {
          provide: TenantService,
          useValue: {
            getPlanLimits: jest.fn((plan: string) => {
              const limits: Record<string, any> = {
                FREE_TRIAL: { maxBots: 1, messagesPerMonth: 100, maxDocs: 3 },
                STARTER: { maxBots: 3, messagesPerMonth: 1000, maxDocs: 10 },
                ENTERPRISE: { maxBots: 50, messagesPerMonth: 25000, maxDocs: -1 },
              };
              return limits[plan] || limits.FREE_TRIAL;
            }),
          },
        },
      ],
    })
      .overrideGuard(SupabaseGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<KnowledgeBffController>(KnowledgeBffController);
    prisma = module.get(PrismaService);
    mockFetch.mockReset();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('upload', () => {
    const mockFile = {
      buffer: Buffer.from('test content'),
      mimetype: 'text/plain',
      originalname: 'test.txt',
    } as Express.Multer.File;

    it('should block upload when document limit reached', async () => {
      (prisma.tenant.findFirst as jest.Mock).mockResolvedValue(tenant);

      // Return 3 existing docs (FREE_TRIAL limit is 3)
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ documents: [{}, {}, {}] }),
      });

      await expect(
        controller.upload(tenantId, userId, mockFile),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should allow upload when under limit', async () => {
      (prisma.tenant.findFirst as jest.Mock).mockResolvedValue(tenant);

      // Return 2 existing docs (under FREE_TRIAL limit of 3)
      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ documents: [{}, {}] }),
        })
        // Upload response
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ document: { id: 'doc-1' } }),
        });

      const result = await controller.upload(tenantId, userId, mockFile);
      expect(result).toEqual({ document: { id: 'doc-1' } });
    });

    it('should allow unlimited upload for enterprise plan', async () => {
      const enterpriseTenant = { ...tenant, plan: 'ENTERPRISE' };
      (prisma.tenant.findFirst as jest.Mock).mockResolvedValue(enterpriseTenant);

      // Should NOT check doc count, go straight to upload
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ document: { id: 'doc-1' } }),
      });

      const result = await controller.upload(tenantId, userId, mockFile);
      expect(result).toEqual({ document: { id: 'doc-1' } });
      // Only 1 fetch call (the upload itself), no list call
      expect(mockFetch).toHaveBeenCalledTimes(1);
    });
  });
});
