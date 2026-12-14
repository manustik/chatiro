import { z } from 'zod';

export const PlanEnum = z.enum(['FREE_TRIAL', 'STARTER', 'PROFESSIONAL', 'ENTERPRISE']);
export type Plan = z.infer<typeof PlanEnum>;

export const TenantStatusEnum = z.enum(['PROVISIONING', 'ACTIVE', 'SUSPENDED', 'CANCELLED']);
export type TenantStatus = z.infer<typeof TenantStatusEnum>;

export const CreateTenantSchema = z.object({
  name: z.string().min(1).max(100),
  slug: z
    .string()
    .min(2)
    .max(50)
    .regex(/^[a-z0-9-]+$/),
  // The plan is assigned server-side. Never accept it from the client.
  language: z.string().default('es'),
});
export type CreateTenantDto = z.infer<typeof CreateTenantSchema>;

export const UpdateTenantConfigSchema = z.object({
  botName: z.string().max(50).optional(),
  welcomeMessage: z.string().max(500).optional(),
  businessDescription: z.string().max(2000).optional(),
  businessHours: z
    .record(
      z.string(),
      z.object({ open: z.string(), close: z.string(), closed: z.boolean().default(false) }),
    )
    .optional(),
  faqContent: z.string().max(10000).optional(),
  sector: z.string().max(100).optional(),
  language: z.string().max(5).optional(),
});
export type UpdateTenantConfigDto = z.infer<typeof UpdateTenantConfigSchema>;
