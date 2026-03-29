import * as Sentry from '@sentry/nestjs';

export function initSentry(serviceName: string): void {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return;

  Sentry.init({
    dsn,
    environment: process.env.NODE_ENV || 'development',
    serverName: serviceName,
    tracesSampleRate: 0.1,
    enabled: !!dsn,
  });
}

export { Sentry };
