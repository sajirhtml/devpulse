import 'dotenv/config';
import type { SignOptions } from 'jsonwebtoken';

/**
 * Reads the JWT signing secret. There is deliberately no fallback value:
 * a missing secret must fail loudly instead of silently signing tokens
 * with a guessable default.
 */
export const getJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not set');
  }
  return secret;
};

export const getJwtExpiry = (): SignOptions['expiresIn'] =>
  (process.env.JWT_EXPIRY || '7d') as SignOptions['expiresIn'];

export const getAllowedOrigins = (): string[] =>
  (process.env.CORS_ORIGIN || 'http://localhost:3000,http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
