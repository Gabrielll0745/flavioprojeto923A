import * as S from '../services/MarketplaceS.mjs';
import { positiveId } from '../utils/errors.mjs';

const wrap = (fn, status = 200) => async (req, res, next) => {
  try { const data = await fn(req); if (status === 204) return res.status(204).end(); return res.status(status).json(data); }
  catch (e) { next(e); }
};
const id = req => positiveId(req.params.id || req.params.usuario_id || req.params.publicacao_id || req.params.conversa_id || req.params.contrato_id || req.params.proposta_id || req.params.pagamento_id || req.params.notificacao_id);
export const controllers = {
  register: wrap(req => S.AuthS.register(req.body), 201),
  login: wrap(req => S.AuthS.login(req.body.email, req.body.senha)),
  userGet: wrap(req => S.UsuarioS.get(id(req))),
  userUpdate: wrap(req => S.UsuarioS.update(id(req), req.user.id, req.body)),
  userDelete: wrap(req => S.UsuarioS.remove(id(req), req.user.id), 204),
  userReviews: wrap(req => S.UsuarioS.reviews(id(req))),
  publicationList: wrap(req => S.PublicacaoS.list(req.query)),
  publicationMine: wrap(req => S.PublicacaoS.mine(req.user.id)),
  publicationCreate: wrap(req => S.PublicacaoS.create(req.user.id, req.body), 201),
  publicationDetail: wrap(req => S.PublicacaoS.detail(id(req))),
  publicationUpdate: wrap(req => S.PublicacaoS.update(id(req), req.user.id, req.body)),
  publicationStatus: wrap(req => S.PublicacaoS.status(id(req), req.user.id, req.body.status)),
  publicationDelete: wrap(req => S.PublicacaoS.remove(id(req), req.user.id), 204),
  conversationCreate: wrap(req => S.ConversaS.create(id(req), req.user.id), 201),
  conversationList: wrap(req => S.ConversaS.list(req.user.id)),
  conversationDetail: wrap(req => S.ConversaS.detail(id(req), req.user.id)),
  messagesList: wrap(req => S.ConversaS.messages(id(req), req.user.id)),
  messageCreate: wrap(req => S.ConversaS.send(id(req), req.user.id, req.body.conteudo), 201),
  proposalList: wrap(req => S.PropostaS.list(id(req), req.user.id)),
  proposalCreate: wrap(req => S.PropostaS.create(id(req), req.user.id, req.body), 201),
  proposalStatus: wrap(req => S.PropostaS.decide(id(req), req.user.id, req.body.status)),
  proposalAccept: wrap(req => S.ContractS.accept(id(req), req.user.id), 201),
  contractList: wrap(req => S.ContractS.list(req.user.id)),
  contractDetail: wrap(req => S.ContractS.detail(id(req), req.user.id)),
  contractStatus: wrap(req => S.ContractS.status(id(req), req.user.id, req.body.status)),
  paymentList: wrap(req => S.PagamentoS.list(id(req), req.user.id)),
  paymentCreate: wrap(req => S.PagamentoS.create(id(req), req.user.id, req.body), 201),
  paymentStatus: wrap(req => S.PagamentoS.status(id(req), req.user.id, req.body.status)),
  reviewCreate: wrap(req => S.AvaliacaoS.create(id(req), req.user.id, req.body), 201),
  notificationList: wrap(req => S.NotificacaoS.list(req.user.id)),
  notificationRead: wrap(req => S.NotificacaoS.read(id(req), req.user.id))
};
