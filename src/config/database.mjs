import 'dotenv/config';
import pg from 'pg';
import { Sequelize } from 'sequelize';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL não configurada. Copie .env.example para .env.');
}

const isProduction = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
const useSsl = isProduction || process.env.DATABASE_URL.includes('sslmode=require');

const sequelize = new Sequelize(process.env.DATABASE_URL, {
  dialect: 'postgres',
  dialectModule: pg,
  logging: process.env.DB_LOGGING === 'true' ? console.log : false,
  dialectOptions: useSsl ? { ssl: { require: true, rejectUnauthorized: false } } : {},
  pool: { max: 5, min: 0, acquire: 30000, idle: 10000 },
  define: { freezeTableName: true }
});

export default sequelize;
