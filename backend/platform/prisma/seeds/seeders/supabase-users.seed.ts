import { createClient } from '@supabase/supabase-js';
import { logger } from '../lib/logger';

export interface SeedUser {
  email: string;
  password: string;
  name: string;
}

export function getSeedUsers(): SeedUser[] {
  const password = process.env.SEED_PASSWORD;

  if (!password) {
    throw new Error(
      'SEED_PASSWORD is required to seed demo users. Set it in .env (dev only).',
    );
  }

  return [
    { email: 'free@chatiro.dev', password, name: 'María (Free Trial)' },
    { email: 'starter@chatiro.dev', password, name: 'Carlos (Starter)' },
    { email: 'pro@chatiro.dev', password, name: 'Laura (Professional)' },
    { email: 'enterprise@chatiro.dev', password, name: 'Javier (Enterprise)' },
  ];
}

function getSupabaseAdmin() {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    logger.error(
      'Faltan SUPABASE_URL y/o SUPABASE_SERVICE_ROLE_KEY en el .env',
    );
    throw new Error('Missing Supabase admin credentials');
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export async function seedSupabaseUsers(): Promise<
  { id: string; email: string }[]
> {
  const supabase = getSupabaseAdmin();

  logger.section('Creando usuarios en Supabase Auth');

  const created: { id: string; email: string }[] = [];
  const users = getSeedUsers();

  for (const user of users) {
    const { data, error } = await supabase.auth.admin.createUser({
      email: user.email,
      password: user.password,
      email_confirm: true,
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

/**
 * Deletes ALL users from Supabase Auth (full reset).
 */
export async function deleteAllSupabaseUsers(): Promise<void> {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) return;

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  logger.section('Eliminando TODOS los usuarios de Supabase Auth');

  const { data } = await supabase.auth.admin.listUsers();
  const allUsers = (data as any)?.users ?? [];

  if (allUsers.length === 0) {
    logger.info('No hay usuarios que eliminar');
    return;
  }

  for (const user of allUsers) {
    await supabase.auth.admin.deleteUser(user.id);
    logger.info(`Eliminado: ${user.email} (${user.id})`);
  }

  logger.success(`${allUsers.length} usuarios eliminados`);
}
