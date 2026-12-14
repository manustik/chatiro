import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { createHmac } from 'node:crypto';
import { WhatsAppController } from './whatsapp.controller';
import { WhatsAppService } from './whatsapp.service';
import { PrismaService } from '../../prisma';
import { ForbiddenException, UnauthorizedException } from '@nestjs/common';

describe('WhatsAppController', () => {
  let controller: WhatsAppController;
  let whatsappService: jest.Mocked<WhatsAppService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [WhatsAppController],
      providers: [
        {
          provide: WhatsAppService,
          useValue: {
            sendMessage: jest.fn(),
            getConnectionStatus: jest.fn(),
            connectViaEmbeddedSignup: jest.fn(),
            disconnect: jest.fn(),
          },
        },
        {
          provide: PrismaService,
          useValue: {
            tenant: { findUnique: jest.fn(), findFirst: jest.fn(), update: jest.fn() },
            whatsAppConversation: { upsert: jest.fn(), findUnique: jest.fn(), update: jest.fn() },
            whatsAppMessageLog: { findUnique: jest.fn(), create: jest.fn() },
          },
        },
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: jest.fn(() => 'http://localhost:3030'),
            get: jest.fn(() => 'REDACTED_VERIFY_TOKEN'),
          },
        },
      ],
    }).compile();

    controller = module.get<WhatsAppController>(WhatsAppController);
    whatsappService = module.get(WhatsAppService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('verifyWebhook', () => {
    it('should return challenge on valid verify token', () => {
      const result = controller.verifyWebhook('subscribe', 'REDACTED_VERIFY_TOKEN', '12345');
      expect(result).toBe(12345);
    });

    it('should throw ForbiddenException on invalid token', () => {
      expect(() => controller.verifyWebhook('subscribe', 'wrong-token', '12345'))
        .toThrow(ForbiddenException);
    });
  });

  describe('sendMessage', () => {
    it('should send a message via WhatsApp service', async () => {
      (whatsappService.sendMessage as jest.Mock).mockResolvedValue(undefined);

      const result = await controller.sendMessage({
        tenantId: 'tenant-1',
        to: '34600111222',
        text: 'Hola!',
      });

      expect(result).toEqual({ ok: true });
      expect(whatsappService.sendMessage).toHaveBeenCalledWith('tenant-1', '34600111222', 'Hola!');
    });

    it('should return error if fields are missing', async () => {
      const result = await controller.sendMessage({
        tenantId: '',
        to: '34600111222',
        text: 'Hola!',
      });

      expect(result).toEqual({ ok: false, reason: 'missing_fields' });
      expect(whatsappService.sendMessage).not.toHaveBeenCalled();
    });

    it('should handle send failures', async () => {
      (whatsappService.sendMessage as jest.Mock).mockRejectedValue(new Error('Cloud API 500'));

      const result = await controller.sendMessage({
        tenantId: 'tenant-1',
        to: '34600111222',
        text: 'Hola!',
      });

      expect(result).toEqual({ ok: false, reason: 'send_failed' });
    });
  });

  describe('handleCloudWebhook', () => {
    function signed(body: unknown) {
      const rawBody = Buffer.from(JSON.stringify(body));
      const signature = `sha256=${createHmac('sha256', 'REDACTED_VERIFY_TOKEN')
        .update(rawBody)
        .digest('hex')}`;
      return { rawBody, signature };
    }

    it('should return ok for non-message events', async () => {
      const body = {
        entry: [{ changes: [{ field: 'account_update', value: {} }] }],
      };
      const { rawBody, signature } = signed(body);

      const result = await controller.handleCloudWebhook(
        signature,
        { rawBody } as any,
        body,
      );
      expect(result).toEqual({ ok: true });
    });

    it('should return ok when no phoneNumberId in metadata', async () => {
      const body = {
        entry: [{ changes: [{ field: 'messages', value: { metadata: {} } }] }],
      };
      const { rawBody, signature } = signed(body);

      const result = await controller.handleCloudWebhook(
        signature,
        { rawBody } as any,
        body,
      );
      expect(result).toEqual({ ok: true });
    });

    it('should reject an invalid Meta signature', async () => {
      const body = { entry: [] };

      await expect(
        controller.handleCloudWebhook(
          'sha256=invalid',
          { rawBody: Buffer.from(JSON.stringify(body)) } as any,
          body,
        ),
      ).rejects.toThrow(UnauthorizedException);
    });
  });
});
