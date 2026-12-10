import { AppError } from '../utils/errors.mjs';
export function notFound(req, res, next) {
  next(new AppError(404, 'ROTA_NAO_ENCONTRADA', 'Rota não encontrada.'));
}
export function errorMiddleware(err, req, res, next) {
  if (err.name === 'SequelizeUniqueConstraintError') {
    return res.status(409).json({ erro: 'REGISTRO_DUPLICADO', mensagem: 'Já existe um registro com esses dados.' });
  }
  if (err.name === 'SequelizeForeignKeyConstraintError') {
    return res.status(409).json({ erro: 'RECURSO_VINCULADO', mensagem: 'O recurso possui dependências e não pode ser removido.' });
  }
  if (err.name === 'SequelizeValidationError' || err.name === 'SequelizeDatabaseError' && err.parent?.code === '23514') {
    return res.status(422).json({ erro: 'DADOS_INVALIDOS', mensagem: err.errors?.[0]?.message || 'Dados inválidos.' });
  }
  const status = err instanceof AppError ? err.status : 500;
  if (status >= 500) console.error(err);
  res.status(status).json({
    erro: err.code || 'ERRO_INTERNO',
    mensagem: status >= 500 && process.env.NODE_ENV === 'production' ? 'Erro interno do servidor.' : err.message
  });
}
