import { DataTypes } from 'sequelize';
import sequelize from '../config/database.mjs';

const timestamps = { createdAt: 'criado_em', updatedAt: 'atualizado_em' };
const common = (tableName) => ({ tableName, ...timestamps });

export const Usuario = sequelize.define('Usuario', {
  id: { type: DataTypes.BIGINT, autoIncrement: true, primaryKey: true },
  nome: { type: DataTypes.STRING(120), allowNull: false },
  email: { type: DataTypes.STRING(255), allowNull: false, unique: true, validate: { isEmail: true } },
  senha: { type: DataTypes.STRING(255), allowNull: false },
  foto: DataTypes.STRING(255)
}, common('usuario'));

export const Publicacao = sequelize.define('Publicacao', {
  id: { type: DataTypes.BIGINT, autoIncrement: true, primaryKey: true },
  usuario_id: { type: DataTypes.BIGINT, allowNull: false },
  titulo: { type: DataTypes.STRING(150), allowNull: false },
  descricao: { type: DataTypes.TEXT, allowNull: false },
  localizacao: DataTypes.STRING(255),
  valor: { type: DataTypes.DECIMAL(12,2), validate: { min: 0 } },
  status: { type: DataTypes.SMALLINT, allowNull: false, defaultValue: 1, validate: { isIn: [[1,2,3]] } }
}, common('publicacao'));

export const Conversa = sequelize.define('Conversa', {
  id: { type: DataTypes.BIGINT, autoIncrement: true, primaryKey: true },
  publicacao_id: { type: DataTypes.BIGINT, allowNull: false },
  usuario_publicador_id: { type: DataTypes.BIGINT, allowNull: false },
  usuario_interessado_id: { type: DataTypes.BIGINT, allowNull: false }
}, common('conversa'));

export const Mensagem = sequelize.define('Mensagem', {
  id: { type: DataTypes.BIGINT, autoIncrement: true, primaryKey: true },
  conversa_id: { type: DataTypes.BIGINT, allowNull: false },
  usuario_id: { type: DataTypes.BIGINT, allowNull: false },
  conteudo: { type: DataTypes.TEXT, allowNull: false },
  tipo: { type: DataTypes.SMALLINT, allowNull: false, defaultValue: 1 },
  criado_em: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
}, { tableName: 'mensagem', timestamps: false });

export const Proposta = sequelize.define('Proposta', {
  id: { type: DataTypes.BIGINT, autoIncrement: true, primaryKey: true },
  publicacao_id: { type: DataTypes.BIGINT, allowNull: false },
  usuario_id: { type: DataTypes.BIGINT, allowNull: false },
  valor: { type: DataTypes.DECIMAL(12,2), allowNull: false, validate: { min: 0 } },
  descricao: DataTypes.TEXT,
  status: { type: DataTypes.SMALLINT, allowNull: false, defaultValue: 1, validate: { isIn: [[1,2,3]] } }
}, common('proposta'));

export const Contrato = sequelize.define('Contrato', {
  id: { type: DataTypes.BIGINT, autoIncrement: true, primaryKey: true },
  publicacao_id: { type: DataTypes.BIGINT, allowNull: false },
  proposta_id: { type: DataTypes.BIGINT, allowNull: false, unique: true },
  contratante_id: { type: DataTypes.BIGINT, allowNull: false },
  prestador_id: { type: DataTypes.BIGINT, allowNull: false },
  valor: { type: DataTypes.DECIMAL(12,2), allowNull: false, validate: { min: 0 } },
  status: { type: DataTypes.SMALLINT, allowNull: false, defaultValue: 1, validate: { isIn: [[1,2,3]] } }
}, common('contrato'));

export const Pagamento = sequelize.define('Pagamento', {
  id: { type: DataTypes.BIGINT, autoIncrement: true, primaryKey: true },
  contrato_id: { type: DataTypes.BIGINT, allowNull: false },
  chave_pix: DataTypes.STRING(255),
  valor: { type: DataTypes.DECIMAL(12,2), allowNull: false, validate: { min: 0 } },
  status: { type: DataTypes.SMALLINT, allowNull: false, defaultValue: 1, validate: { isIn: [[1,2,3]] } }
}, common('pagamento'));

export const Avaliacao = sequelize.define('Avaliacao', {
  id: { type: DataTypes.BIGINT, autoIncrement: true, primaryKey: true },
  contrato_id: { type: DataTypes.BIGINT, allowNull: false },
  avaliador_id: { type: DataTypes.BIGINT, allowNull: false },
  avaliado_id: { type: DataTypes.BIGINT, allowNull: false },
  nota: { type: DataTypes.SMALLINT, allowNull: false, validate: { min: 1, max: 5 } },
  comentario: DataTypes.TEXT
}, { tableName: 'avaliacao', createdAt: 'criado_em', updatedAt: false });

export const Notificacao = sequelize.define('Notificacao', {
  id: { type: DataTypes.BIGINT, autoIncrement: true, primaryKey: true },
  usuario_id: { type: DataTypes.BIGINT, allowNull: false },
  tipo: { type: DataTypes.SMALLINT, allowNull: false },
  titulo: { type: DataTypes.STRING(150), allowNull: false },
  mensagem: { type: DataTypes.TEXT, allowNull: false },
  lida: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false }
}, { tableName: 'notificacao', createdAt: 'criado_em', updatedAt: false });

Usuario.hasMany(Publicacao, { foreignKey: 'usuario_id' }); Publicacao.belongsTo(Usuario, { foreignKey: 'usuario_id', as: 'publicador' });
Publicacao.hasMany(Conversa, { foreignKey: 'publicacao_id' }); Conversa.belongsTo(Publicacao, { foreignKey: 'publicacao_id' });
Conversa.hasMany(Mensagem, { foreignKey: 'conversa_id' }); Mensagem.belongsTo(Conversa, { foreignKey: 'conversa_id' });
Mensagem.belongsTo(Usuario, { foreignKey: 'usuario_id' });
Publicacao.hasMany(Proposta, { foreignKey: 'publicacao_id' }); Proposta.belongsTo(Publicacao, { foreignKey: 'publicacao_id' });
Proposta.belongsTo(Usuario, { foreignKey: 'usuario_id', as: 'proponente' });
Contrato.belongsTo(Publicacao, { foreignKey: 'publicacao_id' }); Contrato.belongsTo(Proposta, { foreignKey: 'proposta_id' });
Contrato.belongsTo(Usuario, { foreignKey: 'contratante_id', as: 'contratante' }); Contrato.belongsTo(Usuario, { foreignKey: 'prestador_id', as: 'prestador' });
Contrato.hasMany(Pagamento, { foreignKey: 'contrato_id' }); Pagamento.belongsTo(Contrato, { foreignKey: 'contrato_id' });
Contrato.hasMany(Avaliacao, { foreignKey: 'contrato_id' }); Avaliacao.belongsTo(Contrato, { foreignKey: 'contrato_id' });
Avaliacao.belongsTo(Usuario, { foreignKey: 'avaliador_id', as: 'avaliador' });
Usuario.hasMany(Notificacao, { foreignKey: 'usuario_id' }); Notificacao.belongsTo(Usuario, { foreignKey: 'usuario_id' });

export { sequelize };
