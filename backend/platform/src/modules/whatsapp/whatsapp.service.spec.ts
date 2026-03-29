import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { WhatsAppService } from './whatsapp.service';
import { PrismaService } from '../../prisma';
import { EvolutionService } from '../evolution';

describe('WhatsAppService', () => {
  let service: WhatsAppService;
  let prisma: jest.Mocked<PrismaService>;
  let evolution: jest.Mocked<EvolutionService>;

  const mockTenant = {
    id: 'tenant-1',
    name: 'Test Business',
    slug: 'test-business',
    whatsappInstanceId: 'saas-test-business',
    whatsappConnected: false,
    whatsappPhoneNumber: null,
    ownerId: 'user-1',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WhatsAppService,
        {
          provide: PrismaService,
          useValue: {
            tenant: {
              findUnique: jest.fn(),
              update: jest.fn(),
            },
          },
        },
        {
          provide: EvolutionService,
          useValue: {
            createInstance: jest.fn(),
            getQrCode: jest.fn(),
            getConnectionState: jest.fn(),
            fetchInstance: jest.fn(),
            sendText: jest.fn(),
          },
        },
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: jest.fn(() => 'http://localhost:3011'),
            get: jest.fn(() => undefined),
          },
        },
      ],
    }).compile();

    service = module.get<WhatsAppService>(WhatsAppService);
    prisma = module.get(PrismaService);
    evolution = module.get(EvolutionService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('provisionInstance', () => {
    it('should create Evolution instance and save to DB', async () => {
      (prisma.tenant.findUnique as jest.Mock).mockResolvedValue(mockTenant);
      (evolution.createInstance as jest.Mock).mockResolvedValue({});
      (prisma.tenant.update as jest.Mock).mockResolvedValue({});

      const result = await service.provisionInstance('tenant-1');

      expect(result).toBe('saas-test-business');
      expect(evolution.createInstance).toHaveBeenCalledWith(
        'saas-test-business',
        'http://localhost:3011/api/v1/whatsapp/webhook/test-business',
      );
      expect(prisma.tenant.update).toHaveBeenCalledWith({
        where: { id: 'tenant-1' },
        data: { whatsappInstanceId: 'saas-test-business' },
      });
    });

    it('should throw NotFoundException if tenant not found', async () => {
      (prisma.tenant.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(service.provisionInstance('unknown')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('getQrCode', () => {
    it('should return QR code for existing instance', async () => {
      (prisma.tenant.findUnique as jest.Mock).mockResolvedValue(mockTenant);
      (evolution.getQrCode as jest.Mock).mockResolvedValue({
        base64: 'data:image/png;base64,QR_DATA',
      });

      const result = await service.getQrCode('tenant-1');

      expect(result).toEqual({ qrCode: 'data:image/png;base64,QR_DATA' });
    });

    it('should provision instance if none exists', async () => {
      const tenantNoInstance = { ...mockTenant, whatsappInstanceId: null };
      (prisma.tenant.findUnique as jest.Mock).mockResolvedValue(
        tenantNoInstance,
      );
      (evolution.createInstance as jest.Mock).mockResolvedValue({});
      (prisma.tenant.update as jest.Mock).mockResolvedValue({});
      (evolution.getQrCode as jest.Mock).mockResolvedValue({
        base64: 'QR_DATA',
      });

      await service.getQrCode('tenant-1');

      expect(evolution.createInstance).toHaveBeenCalled();
      expect(evolution.getQrCode).toHaveBeenCalled();
    });
  });

  describe('getConnectionStatus', () => {
    it('should return disconnected if no instance', async () => {
      const tenantNoInstance = { ...mockTenant, whatsappInstanceId: null };
      (prisma.tenant.findUnique as jest.Mock).mockResolvedValue(
        tenantNoInstance,
      );

      const result = await service.getConnectionStatus('tenant-1');
      expect(result).toEqual({ status: 'disconnected' });
    });

    it('should return connected and save phone on first connection', async () => {
      (prisma.tenant.findUnique as jest.Mock).mockResolvedValue(mockTenant);
      (evolution.getConnectionState as jest.Mock).mockResolvedValue({
        state: 'open',
      });
      (evolution.fetchInstance as jest.Mock).mockResolvedValue([
        { instance: { owner: '34600111222' } },
      ]);
      (prisma.tenant.update as jest.Mock).mockResolvedValue({});

      const result = await service.getConnectionStatus('tenant-1');

      expect(result).toEqual({
        status: 'connected',
        phoneNumber: '34600111222',
      });
      expect(prisma.tenant.update).toHaveBeenCalledWith({
        where: { id: 'tenant-1' },
        data: {
          whatsappConnected: true,
          whatsappPhoneNumber: '34600111222',
        },
      });
    });

    it('should map close state to disconnected', async () => {
      const connectedTenant = { ...mockTenant, whatsappConnected: true };
      (prisma.tenant.findUnique as jest.Mock).mockResolvedValue(
        connectedTenant,
      );
      (evolution.getConnectionState as jest.Mock).mockResolvedValue({
        state: 'close',
      });

      const result = await service.getConnectionStatus('tenant-1');
      expect(result.status).toBe('disconnected');
    });
  });

  describe('sendMessage', () => {
    it('should delegate to Evolution sendText', async () => {
      jest.useFakeTimers();
      (evolution.sendText as jest.Mock).mockResolvedValue({
        key: { id: 'evo-msg-123' },
      });

      await service.sendMessage('saas-demo', '34600111222', 'Hola!');

      expect(evolution.sendText).toHaveBeenCalledWith(
        'saas-demo',
        '34600111222',
        'Hola!',
      );
      jest.useRealTimers();
    });

    it('should track sent messageId to filter bot echoes', async () => {
      jest.useFakeTimers();
      (evolution.sendText as jest.Mock).mockResolvedValue({
        key: { id: 'evo-msg-456' },
      });

      await service.sendMessage('saas-demo', '34600111222', 'Hola!');

      expect(service.isBotSentMessage('evo-msg-456')).toBe(true);
      expect(service.isBotSentMessage('unknown-id')).toBe(false);

      // After timeout, entry should be cleaned up
      jest.advanceTimersByTime(61_000);
      expect(service.isBotSentMessage('evo-msg-456')).toBe(false);

      jest.useRealTimers();
    });

    it('should handle responses without key.id gracefully', async () => {
      jest.useFakeTimers();
      (evolution.sendText as jest.Mock).mockResolvedValue({});

      await service.sendMessage('saas-demo', '34600111222', 'Hola!');

      // Should not throw, just not track anything
      expect(service.isBotSentMessage('')).toBe(false);
      jest.useRealTimers();
    });
  });

  describe('handleConnectionUpdate', () => {
    it('should set whatsappConnected to false on close', async () => {
      (prisma.tenant.update as jest.Mock).mockResolvedValue({});

      await service.handleConnectionUpdate('test-business', { state: 'close' });

      expect(prisma.tenant.update).toHaveBeenCalledWith({
        where: { slug: 'test-business' },
        data: { whatsappConnected: false },
      });
    });

    it('should set whatsappConnected to true on open', async () => {
      (prisma.tenant.update as jest.Mock).mockResolvedValue({});

      await service.handleConnectionUpdate('test-business', { state: 'open' });

      expect(prisma.tenant.update).toHaveBeenCalledWith({
        where: { slug: 'test-business' },
        data: { whatsappConnected: true, status: 'ACTIVE' },
      });
    });
  });
});
