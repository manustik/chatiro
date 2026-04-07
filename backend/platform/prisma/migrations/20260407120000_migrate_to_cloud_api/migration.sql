-- Add Meta Cloud API fields to Tenant
ALTER TABLE "Tenant" ADD COLUMN IF NOT EXISTS "whatsappPhoneNumberId" TEXT;
ALTER TABLE "Tenant" ADD COLUMN IF NOT EXISTS "whatsappAccessToken" TEXT;

-- Create unique index for Cloud API webhook routing
CREATE UNIQUE INDEX IF NOT EXISTS "Tenant_whatsappPhoneNumberId_key" ON "Tenant"("whatsappPhoneNumberId");
