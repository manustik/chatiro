const colors = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
  magenta: '\x1b[35m',
};

export const logger = {
  header(text: string) {
    const line = '═'.repeat(text.length + 4);
    console.log(`\n${colors.cyan}╔${line}╗`);
    console.log(`║  ${colors.bold}${text}${colors.reset}${colors.cyan}  ║`);
    console.log(`╚${line}╝${colors.reset}\n`);
  },

  section(text: string) {
    console.log(`\n${colors.blue}${colors.bold}▸ ${text}${colors.reset}`);
    console.log(`${colors.dim}${'─'.repeat(40)}${colors.reset}`);
  },

  info(text: string) {
    console.log(`${colors.dim}  ℹ ${text}${colors.reset}`);
  },

  success(text: string) {
    console.log(`${colors.green}  ✓ ${text}${colors.reset}`);
  },

  warning(text: string) {
    console.log(`${colors.yellow}  ⚠ ${text}${colors.reset}`);
  },

  error(text: string) {
    console.log(`${colors.red}  ✗ ${text}${colors.reset}`);
  },

  keyValue(key: string, value: string | number) {
    console.log(`  ${colors.dim}${key}:${colors.reset} ${value}`);
  },

  summary(records: Record<string, number>) {
    console.log(`\n${colors.cyan}${colors.bold}Resumen:${colors.reset}`);
    for (const [table, count] of Object.entries(records)) {
      console.log(`  ${colors.dim}${table}:${colors.reset} ${count} registros`);
    }
  },
};
