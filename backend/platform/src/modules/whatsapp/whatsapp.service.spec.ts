import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { WhatsAppService } from './whatsapp.service';
import { PrismaService } from '../../prisma';

describe('WhatsAppService', () => {
  let service: WhatsAppService;
  let prisma: any;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WhatsAppService,
        {
          provide: PrismaService,
          useValue: {
            tenant: {
              findUnique: jest.fn(),
              findFirst: jest.fn(),
              update: jest.fn(),
            },
            whatsAppConversation: { upsert: jest.fn() },
            whatsAppMessageLog: { findUnique: jest.fn(), create: jest.fn() },
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn(() => ''),
            getOrThrow: jest.fn(() => 'http://localhost:3030'),
          },
        },
      ],
    }).compile();

    service = module.get<WhatsAppService>(WhatsAppService);
    prisma = module.get(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getConnectionStatus', () => {
    it('should return disconnected if no phoneNumberId', async () => {
      prisma.tenant.findUnique.mockResolvedValue({
        id: 't1',
        whatsappPhoneNumberId: null,
        whatsappConnected: false,
      });
      const result = await service.getConnectionStatus('t1');
      expect(result.status).toBe('disconnected');
    });

    it('should return connected with phone number', async () => {
      prisma.tenant.findUnique.mockResolvedValue({
        id: 't1',
        whatsappPhoneNumberId: '123',
        whatsappConnected: true,
        whatsappPhoneNumber: '+34600111222',
      });
      const result = await service.getConnectionStatus('t1');
      expect(result.status).toBe('connected');
      expect(result.phoneNumber).toBe('+34600111222');
    });
  });
});
