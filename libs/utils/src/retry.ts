export async function withRetry<T>(
  fn: () => Promise<T>,
  options: {
    retries?: number;
    delay?: number;
    backoff?: number;
    onRetry?: (error: any, attempt: number) => void;
  } = {},
): Promise<T> {
  const { retries = 3, delay = 1000, backoff = 2, onRetry } = options;
  let lastError: any;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (attempt < retries) {
        onRetry?.(error, attempt + 1);
        await new Promise((r) =>
          setTimeout(r, delay * Math.pow(backoff, attempt)),
        );
      }
    }
  }

  throw lastError;
}
