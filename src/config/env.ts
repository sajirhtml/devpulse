import 'dotenv/config';
import type { SignOptions } from 'jsonwebtoken';

/** A missing or invalid setting. Reported as a one-line message, without a stack trace. */
export class ConfigError extends Error {
  name = 'ConfigError';
}

/**
 * Reads the JWT signing secret. There is deliberately no fallback value:
 * a missing secret must fail loudly instead of silently signing tokens
 * with a guessable default.
 */
export const getJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new ConfigError('JWT_SECRET environment variable is not set');
  }
  return secret;
};

/**
 * In production, refuse to fall back to the local-development database
 * (localhost:5432): that only produces a confusing ECONNREFUSED error.
 */
export const assertDatabaseConfigured = (): void => {
  if (process.env.NODE_ENV === 'production' && !process.env.DATABASE_URL && !process.env.DB_HOST) {
    throw new ConfigError(
      'DATABASE_URL environment variable is not set. Set it to your Postgres connection string (e.g. from Neon).',
    );
  }
};

export const getJwtExpiry = (): SignOptions['expiresIn'] =>
  (process.env.JWT_EXPIRY || '7d') as SignOptions['expiresIn'];

export const getAllowedOrigins = (): string[] =>
  (process.env.CORS_ORIGIN || 'http://localhost:3000,http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
