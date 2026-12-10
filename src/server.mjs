import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import sequelize from './config/database.mjs';
import routes from './routes/index.mjs';
import { errorMiddleware, notFound } from './middlewares/errorMiddleware.mjs';

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 24) {
  throw new Error('JWT_SECRET deve possuir ao menos 24 caracteres.');
}

const app = express();
app.set('trust proxy', 1);

app.use(helmet());

const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean)
  : [];

app.use(cors({
  origin: allowedOrigins.length > 0 && !allowedOrigins.includes('*') ? allowedOrigins : true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json({ limit: '1mb' }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: 'draft-7', legacyHeaders: false }));

app.get('/', (req, res) => res.json({ status: 'ok', service: 'prumo-api', version: 'v1', endpoints: '/api/v1' }));
app.get('/health', (req, res) => res.json({ status: 'ok', service: 'prumo-api' }));
app.use('/api/v1', routes);

app.use(notFound);
app.use(errorMiddleware);

if (!process.env.VERCEL) {
  const port = Number(process.env.PORT) || 3000;
  try {
    await sequelize.authenticate();
    console.log('PostgreSQL conectado.');
    app.listen(port, () => console.log(`Prumo API disponível em http://localhost:${port}`));
  } catch (error) {
    console.error('Falha ao conectar ao banco:', error.message);
    process.exit(1);
  }
}

export default app;
