import pool from '../src/config/database';
import { ensureSchema } from '../src/config/schema';

ensureSchema(pool)
  .then(() => {
    console.log('Database initialized successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Database initialization failed:', error);
    process.exit(1);
  });
