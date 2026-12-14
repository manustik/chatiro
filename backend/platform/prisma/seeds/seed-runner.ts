import { config } from 'dotenv';
import { resolve } from 'path';

config({ path: resolve(__dirname, '../../../../.env') });
import { PrismaClient } from '@prisma/client';
import * as readline from 'readline';
import { Preset, PRESETS } from './seed.config';
import { seedDatabase, countRecords } from './index';
import { logger } from './lib/logger';

// ─────────────────────────────────────────────
// CLI helpers
// ─────────────────────────────────────────────

function parseArgs(): { preset?: Preset; yes?: boolean; ownerId?: string } {
  const args = process.argv.slice(2);
  let preset: Preset | undefined;
  let yes = false;
  let ownerId: string | undefined;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--preset' && args[i + 1]) {
      preset = args[++i] as Preset;
    }
    if (args[i] === '--owner' && args[i + 1]) {
      ownerId = args[++i];
    }
    if (args[i] === '--yes' || args[i] === '-y') {
      yes = true;
    }
  }

  return { preset, yes, ownerId };
}

function ask(question: string): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

async function showMenu(): Promise<Preset> {
  const entries = Object.entries(PRESETS) as [Preset, { name: string; description: string }][];

  console.log('');
  console.log('  ┌─────────────────────────────────────────────────────┐');
  console.log('  │              Selecciona un preset                   │');
  console.log('  ├─────────────────────────────────────────────────────┤');

  entries.forEach(([key, value], i) => {
    const num = `${i + 1}`;
    const line = `  ${num}. ${value.name}`;
    const desc = `     ${value.description}`;
    console.log(`  │  ${line.padEnd(50)}│`);
    console.log(`  │  \x1b[2m${desc.padEnd(50)}\x1b[0m│`);
    if (i < entries.length - 1) {
      console.log('  │                                                     │');
    }
  });

  console.log('  └─────────────────────────────────────────────────────┘');

  const answer = await ask('\n  Opción: ');
  const index = parseInt(answer, 10) - 1;

  if (index >= 0 && index < entries.length) {
    return entries[index][0];
  }

  console.log('  Opción no válida, cancelando.');
  process.exit(0);
}

// ─────────────────────────────────────────────
// Main
// ─────────────────────────────────────────────

async function main() {
  if (
    process.env.NODE_ENV === 'production' &&
    process.env.ALLOW_SEED !== 'true'
  ) {
    logger.error(
      'Refusing to run seeds in production. Set ALLOW_SEED=true only if you really need it.',
    );
    process.exit(1);
  }

  const { preset: cliPreset, yes, ownerId } = parseArgs();

  logger.header('Chatiro — Seed Runner');

  const prisma = new PrismaClient();

  try {
    // Show current record count
    const currentCounts = await countRecords(prisma);
    const totalRecords = Object.values(currentCounts).reduce((a, b) => a + b, 0);

    if (totalRecords > 0) {
      logger.warning(`La BD tiene ${totalRecords} registros actualmente`);
      logger.summary(currentCounts);
    } else {
      logger.info('La BD está vacía');
    }

    // Select preset
    let preset: Preset;
    if (cliPreset && cliPreset in PRESETS) {
      preset = cliPreset;
    } else {
      preset = await showMenu();
    }

    logger.keyValue('Preset', PRESETS[preset].name);

    // Confirm
    if (!yes) {
      console.log('');
      logger.warning('Esto borrará TODOS los datos (BD + usuarios Supabase)');
      const confirm = await ask('  ¿Continuar? (y/N): ');
      if (confirm.toLowerCase() !== 'y') {
        console.log('  Cancelado.');
        return;
      }
    }

    // Run
    const start = Date.now();
    await seedDatabase(prisma, preset, { ownerId });

    // Summary
    const finalCounts = await countRecords(prisma);
    const duration = ((Date.now() - start) / 1000).toFixed(1);

    logger.summary(finalCounts);
    logger.success(`Seed completado en ${duration}s`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  logger.error(e.message);
  console.error(e);
  process.exit(1);
});
