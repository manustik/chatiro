export type Preset = 'empty' | 'demo' | 'all-plans' | 'fresh';

export const PRESETS: Record<Preset, { name: string; description: string }> = {
  empty: {
    name: 'Vacío',
    description: 'Limpia toda la BD sin crear datos (ideal para probar onboarding)',
  },
  fresh: {
    name: 'Fresh (onboarding)',
    description: 'Crea 4 cuentas Supabase listas para hacer onboarding (sin tenants)',
  },
  demo: {
    name: 'Demo',
    description: 'Crea un tenant demo con tools preconfiguradas',
  },
  'all-plans': {
    name: 'Todos los planes (con contenido)',
    description: 'Crea 4 tenants (1 por plan) con conversaciones, leads y mensajes de ejemplo',
  },
};
