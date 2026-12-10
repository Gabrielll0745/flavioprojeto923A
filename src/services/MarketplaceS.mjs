import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Op } from 'sequelize';
import { sequelize, Usuario, Publicacao, Conversa, Mensagem, Proposta, Contrato, Pagamento, Avaliacao, Notificacao } from '../models/index.mjs';
import { fail } from '../utils/errors.mjs';

const publicUser = (u) => { const x = u.toJSON(); delete x.senha; return x; };
const notify = (usuario_id, tipo, titulo, mensagem, transaction) =>
  Notificacao.create({ usuario_id, tipo, titulo, mensagem }, { transaction });
const get = async (Model, id, code, transaction) => {
  const item = await Model.findByPk(id, { transaction });
  if (!item) fail(404, code, 'Registro não encontrado.');
  return item;
};
const participant = (c, uid) => Number(c.usuario_publicador_id) === uid || Number(c.usuario_interessado_id) === uid;

export const AuthS = {
  async register(data) {
    const { nome, email, senha } = data;
    if (!nome || !email || !senha || senha.length < 8) fail(422, 'DADOS_INVALIDOS', 'Informe nome, e-mail e senha com ao menos 8 caracteres.');
    const normalized = email.trim().toLowerCase();
    if (await Usuario.findOne({ where: { email: normalized } })) fail(409, 'EMAIL_EM_USO', 'Este e-mail já está cadastrado.');
    const user = await Usuario.create({ nome: nome.trim(), email: normalized, senha: await bcrypt.hash(senha, 12), foto: data.foto || null });
    return publicUser(user);
  },
  async login(email, senha) {
    const user = await Usuario.findOne({ where: { email: String(email || '').trim().toLowerCase() } });
    if (!user || !(await bcrypt.compare(senha || '', user.senha))) fail(401, 'CREDENCIAIS_INVALIDAS', 'E-mail ou senha incorretos.');
    const token = jwt.sign({}, process.env.JWT_SECRET, { subject: String(user.id), expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
    return { token, usuario: publicUser(user) };
  }
};

export const UsuarioS = {
  async get(id) { return publicUser(await get(Usuario, id, 'USUARIO_NAO_ENCONTRADO')); },
  async update(id, uid, data) {
    if (Number(id) !== uid) fail(403, 'NAO_AUTORIZADO', 'Você só pode editar seu próprio perfil.');
    const u = await get(Usuario, id, 'USUARIO_NAO_ENCONTRADO');
    if (data.nome) u.nome = data.nome.trim();
    if (data.foto !== undefined) u.foto = data.foto;
    if (data.email) u.email = data.email.trim().toLowerCase();
    if (data.senha) u.senha = await bcrypt.hash(data.senha, 12);
    await u.save(); return publicUser(u);
  },
  async remove(id, uid) {
    if (Number(id) !== uid) fail(403, 'NAO_AUTORIZADO', 'Você só pode excluir sua própria conta.');
    await (await get(Usuario, id, 'USUARIO_NAO_ENCONTRADO')).destroy();
  },
  async reviews(id) {
    return Avaliacao.findAll({ where: { avaliado_id: id }, include: [{ model: Usuario, as: 'avaliador', attributes: ['id','nome'] }], order: [['criado_em','DESC']] });
  }
};

export const PublicacaoS = {
  async list(query = {}) {
    const where = {};
    if (query.status) where.status = Number(query.status);
    else where.status = 1;
    if (query.q) where[Op.or] = [{ titulo: { [Op.iLike]: `%${query.q}%` } }, { descricao: { [Op.iLike]: `%${query.q}%` } }];
    if (query.localizacao) where.localizacao = { [Op.iLike]: `%${query.localizacao}%` };
    return Publicacao.findAll({ where, include: [{ model: Usuario, as: 'publicador', attributes: ['id','nome','foto'] }], order: [['criado_em','DESC']], limit: Math.min(Number(query.limit) || 50, 100) });
  },
  async create(uid, data) {
    if (!data.titulo?.trim() || !data.descricao?.trim()) fail(422, 'DADOS_INVALIDOS', 'Título e descrição são obrigatórios.');
    if (data.valor != null && Number(data.valor) < 0) fail(422, 'VALOR_INVALIDO', 'O valor não pode ser negativo.');
    return Publicacao.create({ usuario_id: uid, titulo: data.titulo.trim(), descricao: data.descricao.trim(), localizacao: data.localizacao || null, valor: data.valor ?? null, status: 1 });
  },
  async detail(id) {
    return get(Publicacao, id, 'PUBLICACAO_NAO_ENCONTRADA').then(async p => ({
      ...p.toJSON(),
      publicador: await Usuario.findByPk(p.usuario_id, { attributes: ['id','nome','foto'] }),
      propostas: await Proposta.findAll({ where: { publicacao_id: id }, include: [{ model: Usuario, as: 'proponente', attributes: ['id','nome','foto'] }] }),
      contrato: await Contrato.findOne({ where: { publicacao_id: id }, include: [{ model: Usuario, as: 'prestador', attributes: ['id','nome'] }] })
    }));
  },
  async update(id, uid, data) {
    const p = await get(Publicacao, id, 'PUBLICACAO_NAO_ENCONTRADA');
    if (Number(p.usuario_id) !== uid) fail(403, 'NAO_AUTORIZADO', 'Somente o publicador pode editar.');
    if (p.status !== 1) fail(409, 'PUBLICACAO_INDISPONIVEL', 'Apenas publicações disponíveis podem ser editadas.');
    for (const k of ['titulo','descricao','localizacao','valor']) if (data[k] !== undefined) p[k] = data[k];
    await p.save(); return p;
  },
  async status(id, uid, status) {
    const p = await get(Publicacao, id, 'PUBLICACAO_NAO_ENCONTRADA');
    if (Number(p.usuario_id) !== uid) fail(403, 'NAO_AUTORIZADO', 'Somente o publicador pode alterar o status.');
    if (![1,2,3].includes(Number(status)) || Number(status) !== 3 || p.status !== 2) fail(409, 'INVALID_STATUS_TRANSITION', 'Transição de status inválida.');
    p.status = 3; await p.save(); return p;
  },
  async remove(id, uid) {
    const p = await get(Publicacao, id, 'PUBLICACAO_NAO_ENCONTRADA');
    if (Number(p.usuario_id) !== uid) fail(403, 'NAO_AUTORIZADO', 'Somente o publicador pode remover.');
    if (p.status !== 1) fail(409, 'PUBLICACAO_INDISPONIVEL', 'Somente publicações disponíveis podem ser removidas.');
    await p.destroy();
  },
  async mine(uid) { return Publicacao.findAll({ where: { usuario_id: uid }, order: [['criado_em','DESC']] }); }
};

export const ConversaS = {
  async create(publicacao_id, uid) {
    const p = await get(Publicacao, publicacao_id, 'PUBLICACAO_NAO_ENCONTRADA');
    if (Number(p.usuario_id) === uid) fail(422, 'AUTO_CONVERSA', 'Você não pode iniciar conversa na própria publicação.');
    if (p.status !== 1) fail(409, 'PUBLICACAO_INDISPONIVEL', 'Esta publicação não está disponível.');
    const [c] = await Conversa.findOrCreate({ where: { publicacao_id, usuario_interessado_id: uid }, defaults: { publicacao_id, usuario_publicador_id: p.usuario_id, usuario_interessado_id: uid } });
    if (Number(c.usuario_publicador_id) !== Number(p.usuario_id)) fail(409, 'CONVERSA_INVALIDA', 'Conversa inconsistente.');
    if (c.isNewRecord) await notify(p.usuario_id, 1, 'Novo interessado', 'Alguém iniciou uma conversa sobre sua publicação.');
    return c;
  },
  async list(uid) {
    return Conversa.findAll({ where: { [Op.or]: [{ usuario_publicador_id: uid }, { usuario_interessado_id: uid }] },
      include: [{ model: Publicacao, attributes: ['id','titulo'] }, { model: Mensagem, limit: 1, separate: true, order: [['criado_em','DESC']] }], order: [['atualizado_em','DESC']] });
  },
  async detail(id, uid) {
    const c = await get(Conversa, id, 'CONVERSA_NAO_ENCONTRADA');
    if (!participant(c, uid)) fail(403, 'CONVERSA_NAO_AUTORIZADA', 'Você não participa desta conversa.');
    return c;
  },
  async messages(id, uid) {
    await this.detail(id, uid);
    return Mensagem.findAll({ where: { conversa_id: id }, include: [{ model: Usuario, attributes: ['id','nome','foto'] }], order: [['criado_em','ASC']] });
  },
  async send(id, uid, conteudo) {
    if (!conteudo?.trim()) fail(422, 'MENSAGEM_INVALIDA', 'A mensagem não pode ficar vazia.');
    const c = await this.detail(id, uid);
    const m = await Mensagem.create({ conversa_id: id, usuario_id: uid, conteudo: conteudo.trim(), tipo: 1 });
    c.atualizado_em = new Date(); await c.save();
    const target = Number(c.usuario_publicador_id) === uid ? c.usuario_interessado_id : c.usuario_publicador_id;
    await notify(target, 2, 'Nova mensagem', 'Você recebeu uma nova mensagem.');
    return m;
  }
};

export const PropostaS = {
  async create(publicacao_id, uid, data) {
    const p = await get(Publicacao, publicacao_id, 'PUBLICACAO_NAO_ENCONTRADA');
    if (Number(p.usuario_id) === uid) fail(422, 'AUTO_PROPOSTA', 'Você não pode propor para sua própria publicação.');
    if (p.status !== 1) fail(409, 'PUBLICACAO_INDISPONIVEL', 'Esta publicação não aceita propostas.');
    if (data.valor === undefined || !Number.isFinite(Number(data.valor)) || Number(data.valor) < 0) fail(422, 'VALOR_INVALIDO', 'Informe um valor válido maior ou igual a zero.');
    const prop = await Proposta.create({ publicacao_id, usuario_id: uid, valor: data.valor, descricao: data.descricao || null, status: 1 });
    await notify(p.usuario_id, 3, 'Nova proposta', `Você recebeu uma proposta para "${p.titulo}".`);
    return prop;
  },
  async list(publicacao_id, uid) {
    const p = await get(Publicacao, publicacao_id, 'PUBLICACAO_NAO_ENCONTRADA');
    if (Number(p.usuario_id) !== uid) fail(403, 'NAO_AUTORIZADO', 'Somente o publicador pode consultar as propostas.');
    return Proposta.findAll({ where: { publicacao_id }, include: [{ model: Usuario, as: 'proponente', attributes: ['id','nome','foto'] }], order: [['criado_em','DESC']] });
  },
  async decide(id, uid, status) {
    if (![2,3].includes(Number(status))) fail(422, 'STATUS_INVALIDO', 'Status deve ser 2 (aceita) ou 3 (recusada).');
    const prop = await get(Proposta, id, 'PROPOSTA_NAO_ENCONTRADA');
    const p = await get(Publicacao, prop.publicacao_id, 'PUBLICACAO_NAO_ENCONTRADA');
    if (Number(p.usuario_id) !== uid) fail(403, 'NAO_AUTORIZADO', 'Somente o publicador pode decidir.');
    if (prop.status !== 1 || p.status !== 1) fail(409, 'PROPOSTA_INVALIDA', 'A proposta não está mais pendente.');
    if (Number(status) === 2) return ContractS.accept(id, uid);
    prop.status = 3; await prop.save();
    await notify(prop.usuario_id, 5, 'Proposta recusada', 'Sua proposta foi recusada.');
    return prop;
  }
};

export const ContractS = {
  async accept(proposta_id, uid) {
    return sequelize.transaction(async transaction => {
      const prop = await Proposta.findByPk(proposta_id, { transaction, lock: transaction.LOCK.UPDATE });
      if (!prop) fail(404, 'PROPOSTA_NAO_ENCONTRADA', 'Proposta não encontrada.');
      const p = await Publicacao.findByPk(prop.publicacao_id, { transaction, lock: transaction.LOCK.UPDATE });
      if (!p) fail(404, 'PUBLICACAO_NAO_ENCONTRADA', 'Publicação não encontrada.');
      if (Number(p.usuario_id) !== uid) fail(403, 'NAO_AUTORIZADO', 'Somente o publicador pode aceitar.');
      if (p.status !== 1 || prop.status !== 1) fail(409, 'CONTRATO_JA_EXISTE', 'A publicação ou proposta não está mais disponível.');
      if (Number(prop.usuario_id) === uid) fail(422, 'AUTO_CONTRATACAO', 'Não é permitida auto-contratação.');
      prop.status = 2; await prop.save({ transaction });
      await Proposta.update({ status: 3 }, { where: { publicacao_id: p.id, id: { [Op.ne]: prop.id }, status: 1 }, transaction });
      const contract = await Contrato.create({ publicacao_id: p.id, proposta_id: prop.id, contratante_id: uid, prestador_id: prop.usuario_id, valor: prop.valor, status: 1 }, { transaction });
      p.status = 2; await p.save({ transaction });
      await notify(prop.usuario_id, 6, 'Proposta aceita', 'Sua proposta foi aceita. O contrato foi criado.', transaction);
      await notify(uid, 7, 'Contrato criado', 'O contrato está em execução.', transaction);
      return contract;
    });
  },
  async list(uid) {
    return Contrato.findAll({ where: { [Op.or]: [{ contratante_id: uid }, { prestador_id: uid }] },
      include: [{ model: Publicacao }, { model: Usuario, as: 'contratante', attributes: ['id','nome'] }, { model: Usuario, as: 'prestador', attributes: ['id','nome'] }, { model: Pagamento }], order: [['criado_em','DESC']] });
  },
  async detail(id, uid) {
    const c = await get(Contrato, id, 'CONTRATO_NAO_ENCONTRADO');
    if (![Number(c.contratante_id), Number(c.prestador_id)].includes(uid)) fail(403, 'NAO_AUTORIZADO', 'Você não participa deste contrato.');
    return c;
  },
  async status(id, uid, status) {
    const c = await this.detail(id, uid);
    if (Number(status) === 2) {
      if (c.status !== 1) fail(409, 'INVALID_STATUS_TRANSITION', 'Somente contratos em execução podem ser concluídos.');
      return sequelize.transaction(async t => {
        const locked = await Contrato.findByPk(id, { transaction: t, lock: t.LOCK.UPDATE });
        if (locked.status !== 1) fail(409, 'INVALID_STATUS_TRANSITION', 'Contrato já alterado.');
        locked.status = 2; await locked.save({ transaction: t });
        const p = await Publicacao.findByPk(locked.publicacao_id, { transaction: t, lock: t.LOCK.UPDATE });
        p.status = 3; await p.save({ transaction: t });
        await notify(locked.contratante_id, 8, 'Serviço concluído', 'O serviço foi marcado como concluído.', t);
        await notify(locked.prestador_id, 8, 'Serviço concluído', 'O serviço foi marcado como concluído.', t);
        return locked;
      });
    }
    if (Number(status) === 3 && c.status === 1) { c.status = 3; await c.save(); return c; }
    fail(409, 'INVALID_STATUS_TRANSITION', 'Transição de contrato inválida.');
  }
};

export const PagamentoS = {
  async create(contrato_id, uid, data) {
    const c = await ContractS.detail(contrato_id, uid);
    if (c.status !== 1) fail(409, 'CONTRATO_ENCERRADO', 'O contrato não está em execução.');
    if (data.valor === undefined || !Number.isFinite(Number(data.valor)) || Number(data.valor) < 0) fail(422, 'VALOR_INVALIDO', 'Valor de pagamento inválido.');
    const p = await Pagamento.create({ contrato_id, chave_pix: data.chave_pix || null, valor: data.valor, status: 1 });
    const other = Number(c.contratante_id) === uid ? c.prestador_id : c.contratante_id;
    await notify(other, 9, 'Pagamento registrado', 'Um pagamento foi registrado no contrato.');
    return p;
  },
  async list(contrato_id, uid) { await ContractS.detail(contrato_id, uid); return Pagamento.findAll({ where: { contrato_id } }); },
  async status(id, uid, status) {
    if (![2,3].includes(Number(status))) fail(422, 'STATUS_INVALIDO', 'Status inválido.');
    const pg = await get(Pagamento, id, 'PAGAMENTO_NAO_ENCONTRADO');
    const c = await ContractS.detail(pg.contrato_id, uid);
    if (Number(c.contratante_id) !== uid) fail(403, 'NAO_AUTORIZADO', 'Somente o contratante pode confirmar/cancelar o pagamento.');
    if (pg.status !== 1) fail(409, 'INVALID_STATUS_TRANSITION', 'Pagamento já processado.');
    pg.status = Number(status); await pg.save(); return pg;
  }
};

export const AvaliacaoS = {
  async create(contrato_id, uid, data) {
    const c = await ContractS.detail(contrato_id, uid);
    if (c.status !== 2) fail(409, 'CONTRATO_NAO_CONCLUIDO', 'Avaliações só podem ser feitas após a conclusão.');
    const avaliado_id = Number(c.contratante_id) === uid ? Number(c.prestador_id) : Number(c.contratante_id);
    if (!Number.isInteger(Number(data.nota)) || Number(data.nota) < 1 || Number(data.nota) > 5) fail(422, 'NOTA_INVALIDA', 'A nota deve ser entre 1 e 5.');
    const exists = await Avaliacao.findOne({ where: { contrato_id, avaliador_id: uid, avaliado_id } });
    if (exists) fail(409, 'AVALIACAO_DUPLICADA', 'Você já avaliou este participante neste contrato.');
    const a = await Avaliacao.create({ contrato_id, avaliador_id: uid, avaliado_id, nota: Number(data.nota), comentario: data.comentario || null });
    await notify(avaliado_id, 10, 'Nova avaliação', 'Você recebeu uma avaliação.');
    return a;
  }
};

export const NotificacaoS = {
  list(uid) { return Notificacao.findAll({ where: { usuario_id: uid }, order: [['criado_em','DESC']], limit: 100 }); },
  async read(id, uid) {
    const n = await get(Notificacao, id, 'NOTIFICACAO_NAO_ENCONTRADA');
    if (Number(n.usuario_id) !== uid) fail(403, 'NAO_AUTORIZADO', 'Notificação não pertence ao usuário.');
    n.lida = true; await n.save(); return n;
  }
};
