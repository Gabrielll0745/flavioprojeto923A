# Prumo API (Backend)

API REST desenvolvida com **Node.js**, **Express**, **Sequelize** e **PostgreSQL (Neon)**, preparada para deploy serverless no **Vercel**.

## Entidades e Relacionamentos

O banco possui 9 entidades relacionadas em `src/models/index.mjs` e `sql/schema.sql`:
- `Usuario`
- `Publicacao`
- `Conversa`
- `Mensagem`
- `Proposta`
- `Contrato`
- `Pagamento`
- `Avaliacao`
- `Notificacao`

## Configuração Local

1. Instale as dependências:
   ```bash
   npm install
   ```
2. Copie `.env.example` para `.env` e preencha `DATABASE_URL` (connection string do **Neon** com `?sslmode=require`) e `JWT_SECRET` (mínimo 24 caracteres).
3. Crie as tabelas no Neon:
   ```bash
   npm run db:sync
   ```
4. Execute a API:
   ```bash
   npm run dev
   ```
5. Execute os testes:
   ```bash
   npm test
   ```

## Deploy no Vercel

1. Suba esta pasta (`prumo-api`) para um repositório próprio no GitHub.
2. No Vercel, crie um novo projeto apontando para esse repositório.
3. Configure as variáveis de ambiente no Vercel:
   - `NODE_ENV=production`
   - `DATABASE_URL` (URL pooled do Neon com `sslmode=require`)
   - `JWT_SECRET` (chave secreta com 24+ caracteres)
   - `JWT_EXPIRES_IN=7d`
   - `CORS_ORIGIN` (URL do projeto frontend PWA no Vercel, ex.: `https://prumo-pwa.vercel.app`)
4. Faça o deploy. O endpoint `/health` retornará `{"status":"ok","service":"prumo-api"}`.
