import { z } from 'zod';

export const CreateCampaignSchema = z.object({
  name: z.string().min(1).max(100),
  message: z.string().min(1).max(4096),
});

export type CreateCampaignDto = z.infer<typeof CreateCampaignSchema>;
