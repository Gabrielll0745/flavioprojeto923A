import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sequelize from '../config/database.mjs';

const schemaPath = fileURLToPath(new URL('../../sql/schema.sql', import.meta.url));
const schema = await readFile(schemaPath, 'utf8');
const statements = schema
  .split(';')
  .map((statement) => statement.replace(/^\s*--.*$/gm, '').trim())
  .filter(Boolean);

try {
  await sequelize.authenticate();
  await sequelize.transaction(async (transaction) => {
    for (const statement of statements) {
      await sequelize.query(statement, { transaction });
    }
  });
  console.log(`Banco Prumo sincronizado: ${statements.length} comandos SQL executados.`);
} catch (error) {
  console.error('Falha ao sincronizar o banco Prumo:', error.message);
  process.exitCode = 1;
} finally {
  await sequelize.close();
}
