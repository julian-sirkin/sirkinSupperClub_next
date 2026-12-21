type ErrorDetails = Record<string, unknown>;

/**
 * Writes one JSON line to stderr so it is searchable in Vercel runtime logs.
 * Never pass secrets in `details`.
 */
export const logError = (context: string, error: unknown, details: ErrorDetails = {}): void => {
  const normalizedError = error instanceof Error ? error : new Error(String(error));

  console.error(
    JSON.stringify({
      level: 'error',
      context,
      message: normalizedError.message,
      name: normalizedError.name,
      stack: normalizedError.stack,
      ...details,
      at: new Date().toISOString(),
    })
  );
};
