import { z } from 'zod';

export const WhatsAppMessageSchema = z.object({
  from: z.string(),
  message: z.string(),
  type: z.enum(['text', 'audio', 'image', 'document', 'video', 'sticker', 'location']),
  messageId: z.string(),
  timestamp: z.string(),
  isGroup: z.boolean().default(false),
  fromMe: z.boolean().default(false),
  pushName: z.string().optional(),
  mediaUrl: z.string().optional(),
});
export type WhatsAppMessageDto = z.infer<typeof WhatsAppMessageSchema>;

export const WhatsAppConnectionStatusSchema = z.object({
  status: z.enum(['disconnected', 'connecting', 'connected']),
  phoneNumber: z.string().optional(),
});
export type WhatsAppConnectionStatusDto = z.infer<typeof WhatsAppConnectionStatusSchema>;
