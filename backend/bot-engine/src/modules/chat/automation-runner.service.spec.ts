import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { AutomationRunnerService } from './automation-runner.service';
import { PrismaService } from '../../prisma';

describe('AutomationRunnerService', () => {
  let service: AutomationRunnerService;
  let prisma: any;

  const mockTenant: any = {
    id: 'tenant-1',
    name: 'Test Biz',
    whatsappInstanceId: 'instance-1',
    ownerPhone: '5491155551234',
  };

  const mockAutomationLead = {
    id: 'auto-1',
    tenantId: 'tenant-1',
    name: 'Welcome lead',
    triggerType: 'NEW_LEAD',
    triggerConfig: {},
    actionType: 'SEND_WHATSAPP',
    actionConfig: { message: 'Hola {{name}}, gracias por tu interes en {{interest}}' },
    enabled: true,
    executionCount: 0,
  };

  const mockAutomationKeyword = {
    id: 'auto-2',
    tenantId: 'tenant-1',
    name: 'Promo keyword',
    triggerType: 'KEYWORD',
    triggerConfig: { keywords: ['promo', 'descuento'] },
    actionType: 'NOTIFY_OWNER',
    actionConfig: { message: 'Cliente pregunto por promos: {{message}}' },
    enabled: true,
    executionCount: 0,
  };

  const mockAutomationDisabled = {
    ...mockAutomationLead,
    id: 'auto-3',
    enabled: false,
  };

  let fetchSpy: jest.SpyInstance;

  beforeEach(async () => {
    fetchSpy = jest.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
    } as Response);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AutomationRunnerService,
        {
          provide: PrismaService,
          useValue: {
            automation: {
              findMany: jest.fn(),
              update: jest.fn(),
            },
          },
        },
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: jest.fn((key: string) => {
              if (key === 'PLATFORM_URL') return 'http://localhost:3011';
              return '';
            }),
          },
        },
      ],
    }).compile();

    service = module.get<AutomationRunnerService>(AutomationRunnerService);
    prisma = module.get(PrismaService);
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('renderTemplate', () => {
    it('should replace template variables', () => {
      const result = service.renderTemplate('Hola {{name}}, tu tel es {{phone}}', {
        name: 'Juan',
        phone: '123456',
      });
      expect(result).toBe('Hola Juan, tu tel es 123456');
    });

    it('should replace missing variables with empty string', () => {
      const result = service.renderTemplate('Hola {{name}}, email: {{email}}', {
        name: 'Ana',
      });
      expect(result).toBe('Hola Ana, email: ');
    });
  });

  describe('evaluate', () => {
    it('should match NEW_LEAD trigger', async () => {
      prisma.automation.findMany.mockResolvedValue([mockAutomationLead]);
      prisma.automation.update.mockResolvedValue({});

      await service.evaluate({
        trigger: 'NEW_LEAD',
        tenant: mockTenant,
        data: { name: 'Carlos', phone: '5491100001111', interest: 'corte de pelo' },
      });

      // Wait for fire-and-forget
      await new Promise((r) => setTimeout(r, 50));

      expect(fetchSpy).toHaveBeenCalledWith(
        'http://localhost:3011/api/v1/whatsapp/send',
        expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining('Carlos'),
        }),
      );
      expect(prisma.automation.update).toHaveBeenCalledWith({
        where: { id: 'auto-1' },
        data: { executionCount: { increment: 1 } },
      });
    });

    it('should match KEYWORD trigger with case-insensitive match', async () => {
      prisma.automation.findMany.mockResolvedValue([mockAutomationKeyword]);
      prisma.automation.update.mockResolvedValue({});

      await service.evaluate({
        trigger: 'KEYWORD',
        tenant: mockTenant,
        data: { message: 'Tienen alguna PROMO activa?', phone: '5491100002222' },
      });

      await new Promise((r) => setTimeout(r, 50));

      expect(fetchSpy).toHaveBeenCalledWith(
        'http://localhost:3011/api/v1/whatsapp/send',
        expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining('5491155551234'), // ownerPhone
        }),
      );
    });

    it('should NOT match KEYWORD trigger when no keywords match', async () => {
      prisma.automation.findMany.mockResolvedValue([mockAutomationKeyword]);

      await service.evaluate({
        trigger: 'KEYWORD',
        tenant: mockTenant,
        data: { message: 'Hola, quiero reservar una mesa', phone: '5491100003333' },
      });

      await new Promise((r) => setTimeout(r, 50));

      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it('should ignore disabled automations', async () => {
      prisma.automation.findMany.mockResolvedValue([]);

      await service.evaluate({
        trigger: 'NEW_LEAD',
        tenant: mockTenant,
        data: { name: 'Test', phone: '123' },
      });

      await new Promise((r) => setTimeout(r, 50));

      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it('should not match different trigger type', async () => {
      prisma.automation.findMany.mockResolvedValue([mockAutomationLead]);

      await service.evaluate({
        trigger: 'NEW_APPOINTMENT',
        tenant: mockTenant,
        data: { name: 'Test', phone: '123', date: '2026-04-01', time: '10:00', service: 'corte' },
      });

      await new Promise((r) => setTimeout(r, 50));

      expect(fetchSpy).not.toHaveBeenCalled();
    });
  });
});
