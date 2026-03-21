import { z } from 'zod';

export const CreateAutomationSchema = z.object({
  name: z.string().min(1).max(100),
  triggerType: z.enum(['NEW_LEAD', 'NEW_APPOINTMENT', 'KEYWORD']),
  triggerConfig: z.object({
    keywords: z.array(z.string().min(1)).optional(),
  }).default({}),
  actionType: z.enum(['SEND_WHATSAPP', 'NOTIFY_OWNER']),
  actionConfig: z.object({
    message: z.string().min(1).max(4096).optional(),
  }).default({}),
});

export type CreateAutomationDto = z.infer<typeof CreateAutomationSchema>;

export const UpdateAutomationSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  triggerConfig: z.object({ keywords: z.array(z.string().min(1)).optional() }).optional(),
  actionConfig: z.object({ message: z.string().min(1).max(4096).optional() }).optional(),
  enabled: z.boolean().optional(),
});

export type UpdateAutomationDto = z.infer<typeof UpdateAutomationSchema>;
