export type Preset = 'empty' | 'demo' | 'all-plans';

export const PRESETS: Record<Preset, { name: string; description: string }> = {
  empty: {
    name: 'Vacío',
    description: 'Limpia toda la BD sin crear datos (ideal para probar onboarding)',
  },
  demo: {
    name: 'Demo',
    description: 'Crea un tenant demo con tools preconfiguradas',
  },
  'all-plans': {
    name: 'Todos los planes',
    description: 'Crea 4 tenants (1 por plan) bajo el mismo owner. Usa SEED_OWNER_ID o --owner <id>',
  },
};
