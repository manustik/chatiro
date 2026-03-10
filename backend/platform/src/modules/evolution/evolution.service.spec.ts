import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { EvolutionService } from './evolution.service';

const mockFetch = jest.fn();
global.fetch = mockFetch;

describe('EvolutionService', () => {
  let service: EvolutionService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EvolutionService,
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: jest.fn((key: string) => {
              const map: Record<string, string> = {
                EVOLUTION_API_URL: 'http://localhost:8080',
                EVOLUTION_API_KEY: 'test-api-key',
              };
              return map[key];
            }),
          },
        },
      ],
    }).compile();

    service = module.get<EvolutionService>(EvolutionService);
    mockFetch.mockReset();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createInstance', () => {
    it('should call Evolution API to create instance', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({ instanceName: 'saas-demo', status: 'created' }),
      });

      const result = await service.createInstance(
        'saas-demo',
        'http://localhost:3011/api/v1/whatsapp/webhook/demo',
      );

      expect(result).toEqual({ instanceName: 'saas-demo', status: 'created' });
      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:8080/instance/create',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({ apikey: 'test-api-key' }),
        }),
      );
    });

    it('should throw on API error', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 500,
        text: async () => 'Internal Server Error',
      });

      await expect(
        service.createInstance('saas-demo', 'http://webhook.url'),
      ).rejects.toThrow('Evolution API 500');
    });
  });

  describe('sendText', () => {
    it('should send text message via Evolution API', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({ status: 'sent' }),
      });

      await service.sendText('saas-demo', '34600111222', 'Hola!');

      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:8080/message/sendText/saas-demo',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ number: '34600111222', text: 'Hola!' }),
        }),
      );
    });
  });

  describe('getConnectionState', () => {
    it('should return connection state', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({ instance: { state: 'open' } }),
      });

      const result = await service.getConnectionState('saas-demo');
      expect(result).toEqual({ state: 'open' });
    });
  });

  describe('getQrCode', () => {
    it('should return QR code data', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          pairingCode: null,
          code: '2@abc',
          base64: 'data:image/png;base64,QR',
          count: 1,
        }),
      });

      const result = await service.getQrCode('saas-demo');
      expect(result.base64).toBe('data:image/png;base64,QR');
    });
  });
});
