/** Fails at startup, not on the first request, when config is missing. */
export function validateEnv(env: Record<string, unknown>) {
  if (!env.DATABASE_URL) {
    throw new Error('DATABASE_URL is missing. Copy api/.env.example to api/.env');
  }
  const port = Number(env.PORT ?? 3000);
  if (!Number.isInteger(port)) throw new Error('PORT must be a number');
  return { ...env, PORT: port };
}
