export type Preset = 'empty' | 'demo';

export const PRESETS: Record<Preset, { name: string; description: string }> = {
  empty: {
    name: 'Vacío',
    description: 'Limpia toda la BD sin crear datos (ideal para probar onboarding)',
  },
  demo: {
    name: 'Demo',
    description: 'Crea un tenant demo con tools preconfiguradas',
  },
};
