import { afterEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { assertDatabaseConfigured, ConfigError, getJwtSecret } from '../src/config/env';

const KEYS = ['NODE_ENV', 'DATABASE_URL', 'DB_HOST', 'JWT_SECRET'] as const;
const saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));

const setEnv = (values: Partial<Record<(typeof KEYS)[number], string>>) => {
  for (const key of KEYS) delete process.env[key];
  Object.assign(process.env, values);
};

afterEach(() => {
  for (const key of KEYS) {
    if (saved[key] === undefined) delete process.env[key];
    else process.env[key] = saved[key];
  }
});

describe('assertDatabaseConfigured', () => {
  test('throws a ConfigError in production without DATABASE_URL or DB_HOST', () => {
    setEnv({ NODE_ENV: 'production' });
    assert.throws(assertDatabaseConfigured, (err) => err instanceof ConfigError && /DATABASE_URL/.test(err.message));
  });

  test('passes in production when DATABASE_URL is set', () => {
    setEnv({ NODE_ENV: 'production', DATABASE_URL: 'postgresql://u:p@db.example.com/app' });
    assert.doesNotThrow(assertDatabaseConfigured);
  });

  test('passes in production when DB_HOST is set', () => {
    setEnv({ NODE_ENV: 'production', DB_HOST: 'db.example.com' });
    assert.doesNotThrow(assertDatabaseConfigured);
  });

  test('allows the localhost default outside production', () => {
    setEnv({ NODE_ENV: 'development' });
    assert.doesNotThrow(assertDatabaseConfigured);
  });
});

describe('getJwtSecret', () => {
  test('throws a ConfigError when JWT_SECRET is missing', () => {
    setEnv({});
    assert.throws(getJwtSecret, ConfigError);
  });
});
