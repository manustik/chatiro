import { createClient } from '@supabase/supabase-js';
import { logger } from '../lib/logger';

export interface SeedUser {
  email: string;
  password: string;
  name: string;
}

const SEED_USERS: SeedUser[] = [
  { email: 'free@chatiro.dev', password: 'REDACTED_SEED_PASSWORD', name: 'María (Free Trial)' },
  { email: 'starter@chatiro.dev', password: 'REDACTED_SEED_PASSWORD', name: 'Carlos (Starter)' },
  { email: 'pro@chatiro.dev', password: 'REDACTED_SEED_PASSWORD', name: 'Laura (Professional)' },
  { email: 'enterprise@chatiro.dev', password: 'REDACTED_SEED_PASSWORD', name: 'Javier (Enterprise)' },
];

export function getSeedUsers(): SeedUser[] {
  return SEED_USERS;
}

export async function seedSupabaseUsers(): Promise<
  { id: string; email: string }[]
> {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    logger.error(
      'Faltan SUPABASE_URL y/o SUPABASE_SERVICE_ROLE_KEY en el .env',
    );
    logger.info(
      'Añade estas variables al .env de platform para crear usuarios en Supabase',
    );
    throw new Error('Missing Supabase admin credentials');
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  logger.section('Creando usuarios en Supabase Auth');

  const created: { id: string; email: string }[] = [];

  for (const user of SEED_USERS) {
    // Try to delete existing user with this email first
    const { data: existing } = await supabase.auth.admin.listUsers();
    const users = (existing as any)?.users ?? [];
    const existingUser = users.find(
      (u: any) => u.email === user.email,
    );

    if (existingUser) {
      await supabase.auth.admin.deleteUser(existingUser.id);
      logger.info(`Eliminado usuario existente: ${user.email}`);
    }

    // Create fresh user
    const { data, error } = await supabase.auth.admin.createUser({
      email: user.email,
      password: user.password,
      email_confirm: true, // Auto-confirm email
      user_metadata: { name: user.name },
    });

    if (error) {
      logger.error(`Error creando ${user.email}: ${error.message}`);
      throw error;
    }

    logger.success(`${user.email} (${user.name})`);
    created.push({ id: data.user.id, email: user.email });
  }

  return created;
}

export async function deleteSupabaseUsers(): Promise<void> {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) return;

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data } = await supabase.auth.admin.listUsers();
  const seedEmails = SEED_USERS.map((u) => u.email);
  const allUsers = (data as any)?.users ?? [];

  for (const user of allUsers) {
    if (user.email && seedEmails.includes(user.email)) {
      await supabase.auth.admin.deleteUser(user.id);
      logger.info(`Eliminado de Supabase: ${user.email}`);
    }
  }
}
