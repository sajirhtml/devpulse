import { Pool } from 'pg';
import './env';

/**
 * TLS is on in production by default. Set DATABASE_SSL=false for databases
 * reached over a private network (e.g. Render's internal connection string).
 */
const useSsl =
  process.env.DATABASE_SSL === 'true' ||
  (process.env.NODE_ENV === 'production' && process.env.DATABASE_SSL !== 'false');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 5432),
  database: process.env.DB_NAME || 'devpulse',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  ssl: useSsl ? { rejectUnauthorized: false } : false,
});

export default pool;
