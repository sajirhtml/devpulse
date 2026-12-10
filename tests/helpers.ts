import { mock } from 'node:test';
import * as jwt from 'jsonwebtoken';
import pool from '../src/config/database';

// The secret is read lazily on each request, so setting it here is enough.
process.env.JWT_SECRET = 'test-secret';

export type QueryHandler = (sql: string, params: unknown[]) => { rows: unknown[]; rowCount?: number };

export interface RecordedQuery {
  sql: string;
  params: unknown[];
}

/** Replaces pool.query with a fake. Returns the list of queries the code under test ran. */
export const mockDb = (handler: QueryHandler): RecordedQuery[] => {
  const calls: RecordedQuery[] = [];
  mock.method(pool, 'query', async (sql: string, params: unknown[] = []) => {
    calls.push({ sql, params });
    const result = handler(sql, params);
    return { rowCount: result.rows.length, ...result };
  });
  return calls;
};

export const users = {
  contributor: { id: 1, name: 'Casey Contributor', email: 'casey@example.com', role: 'contributor' },
  otherContributor: { id: 2, name: 'Ollie Other', email: 'ollie@example.com', role: 'contributor' },
  maintainer: { id: 3, name: 'Morgan Maintainer', email: 'morgan@example.com', role: 'maintainer' },
} as const;

export const tokenFor = (user: (typeof users)[keyof typeof users]) =>
  jwt.sign({ id: user.id, name: user.name, email: user.email, role: user.role }, 'test-secret');

/** Handles the user lookup made by the auth middleware. */
export const authLookup = (sql: string, params: unknown[]) => {
  if (sql.startsWith('SELECT id, name, email, role FROM users WHERE id')) {
    const user = Object.values(users).find((u) => u.id === params[0]);
    return { rows: user ? [user] : [] };
  }
  return null;
};

export const sampleIssue = {
  id: 10,
  title: 'Login button unresponsive',
  description: 'Clicking login does nothing on Safari 17 for most users.',
  type: 'bug',
  status: 'open',
  reporter_id: 1,
  created_at: '2026-01-20T10:30:00.000Z',
  updated_at: '2026-01-20T10:30:00.000Z',
};
