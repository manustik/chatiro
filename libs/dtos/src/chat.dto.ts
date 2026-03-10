import { z } from 'zod';

export const ChatCompletionRequestSchema = z.object({
  tenantId: z.string().uuid(),
  conversationId: z.string().optional(),
  message: z.string(),
  from: z.string(),
  messageType: z.string().default('text'),
});
export type ChatCompletionRequestDto = z.infer<typeof ChatCompletionRequestSchema>;

export const ChatBotResponseSchema = z.object({
  conversationId: z.string(),
  message: z.string(),
  action: z.enum(['show_carousel', 'transfer_to_agent', 'collect_data', 'none']).optional(),
  data: z.any().optional(),
  timestamp: z.string(),
});
export type ChatBotResponseDto = z.infer<typeof ChatBotResponseSchema>;
