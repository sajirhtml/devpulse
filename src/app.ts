import express from 'express';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import { getAllowedOrigins } from './config/env';
import { openApiSpec } from './docs/openapi';
import { errorHandler, notFoundHandler } from './middleware/error';
import authRoutes from './modules/auth/auth.routes';
import issuesRoutes from './modules/issues/issues.routes';

const app = express();

const corsOptions: cors.CorsOptions = {
  origin: getAllowedOrigins(),
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.disable('x-powered-by');
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
app.use(express.json({ limit: '100kb' }));

app.get('/', (_req, res) => {
  res.json({ success: true, message: 'DevPulse API is running', docs: '/docs' });
});

app.get('/health', (_req, res) => {
  res.json({ success: true, status: 'ok' });
});

app.get('/openapi.json', (_req, res) => {
  res.json(openApiSpec);
});
app.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec, { customSiteTitle: 'DevPulse API Docs' }));

app.use('/api/auth', authRoutes);
app.use('/api/issues', issuesRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
