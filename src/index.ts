import { getJwtSecret } from './config/env';
import app from './app';
import pool from './config/database';

const PORT = Number(process.env.PORT || 5000);

const startServer = async () => {
  try {
    getJwtSecret(); // refuse to start without a signing secret
    await pool.query('SELECT 1');

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`DevPulse API running on port ${PORT} (docs at /docs)`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

if (require.main === module) {
  startServer();
}

// Vercel's Node runtime imports the app as a CommonJS module instead of starting a server.
export default app;
module.exports = app;
