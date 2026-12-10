export class AppError extends Error {
  constructor(status, code, message) {
    super(message); this.status = status; this.code = code;
  }
}
export const fail = (status, code, message) => { throw new AppError(status, code, message); };
export const requireFields = (body, fields) => {
  const missing = fields.filter((f) => body[f] === undefined || body[f] === null || body[f] === '');
  if (missing.length) fail(422, 'DADOS_INVALIDOS', `Campos obrigatórios: ${missing.join(', ')}.`);
};
export const positiveId = (value, name = 'id') => {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) fail(422, 'ID_INVALIDO', `${name} inválido.`);
  return n;
};
