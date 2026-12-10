-- Esquema oficial do Prumo conforme SPECIFICATION.md
-- Seguro para execução repetida em banco novo ou já provisionado.
CREATE TABLE IF NOT EXISTS usuario (
    id BIGSERIAL PRIMARY KEY,
    nome VARCHAR(120) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    senha VARCHAR(255) NOT NULL,
    foto VARCHAR(255),
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS publicacao (
    id BIGSERIAL PRIMARY KEY,
    usuario_id BIGINT NOT NULL REFERENCES usuario(id) ON DELETE RESTRICT,
    titulo VARCHAR(150) NOT NULL,
    descricao TEXT NOT NULL,
    localizacao VARCHAR(255),
    valor NUMERIC(12,2),
    status SMALLINT NOT NULL DEFAULT 1,
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS conversa (
    id BIGSERIAL PRIMARY KEY,
    publicacao_id BIGINT NOT NULL REFERENCES publicacao(id) ON DELETE CASCADE,
    usuario_publicador_id BIGINT NOT NULL REFERENCES usuario(id) ON DELETE RESTRICT,
    usuario_interessado_id BIGINT NOT NULL REFERENCES usuario(id) ON DELETE RESTRICT,
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_conversa_publicacao_interessado UNIQUE (publicacao_id, usuario_interessado_id),
    CONSTRAINT ck_conversa_usuarios_diferentes CHECK (usuario_publicador_id <> usuario_interessado_id)
);

CREATE TABLE IF NOT EXISTS mensagem (
    id BIGSERIAL PRIMARY KEY,
    conversa_id BIGINT NOT NULL REFERENCES conversa(id) ON DELETE CASCADE,
    usuario_id BIGINT NOT NULL REFERENCES usuario(id) ON DELETE RESTRICT,
    conteudo TEXT NOT NULL,
    tipo SMALLINT NOT NULL DEFAULT 1,
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS proposta (
    id BIGSERIAL PRIMARY KEY,
    publicacao_id BIGINT NOT NULL REFERENCES publicacao(id) ON DELETE CASCADE,
    usuario_id BIGINT NOT NULL REFERENCES usuario(id) ON DELETE RESTRICT,
    valor NUMERIC(12,2) NOT NULL,
    descricao TEXT,
    status SMALLINT NOT NULL DEFAULT 1,
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ck_proposta_valor CHECK (valor >= 0)
);

CREATE TABLE IF NOT EXISTS contrato (
    id BIGSERIAL PRIMARY KEY,
    publicacao_id BIGINT NOT NULL REFERENCES publicacao(id) ON DELETE RESTRICT,
    proposta_id BIGINT NOT NULL UNIQUE REFERENCES proposta(id) ON DELETE RESTRICT,
    contratante_id BIGINT NOT NULL REFERENCES usuario(id) ON DELETE RESTRICT,
    prestador_id BIGINT NOT NULL REFERENCES usuario(id) ON DELETE RESTRICT,
    valor NUMERIC(12,2) NOT NULL,
    status SMALLINT NOT NULL DEFAULT 1,
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ck_contrato_usuarios_diferentes CHECK (contratante_id <> prestador_id),
    CONSTRAINT ck_contrato_valor CHECK (valor >= 0)
);

CREATE TABLE IF NOT EXISTS pagamento (
    id BIGSERIAL PRIMARY KEY,
    contrato_id BIGINT NOT NULL REFERENCES contrato(id) ON DELETE CASCADE,
    chave_pix VARCHAR(255),
    valor NUMERIC(12,2) NOT NULL,
    status SMALLINT NOT NULL DEFAULT 1,
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ck_pagamento_valor CHECK (valor >= 0)
);

CREATE TABLE IF NOT EXISTS avaliacao (
    id BIGSERIAL PRIMARY KEY,
    contrato_id BIGINT NOT NULL REFERENCES contrato(id) ON DELETE CASCADE,
    avaliador_id BIGINT NOT NULL REFERENCES usuario(id) ON DELETE RESTRICT,
    avaliado_id BIGINT NOT NULL REFERENCES usuario(id) ON DELETE RESTRICT,
    nota SMALLINT NOT NULL,
    comentario TEXT,
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ck_avaliacao_usuarios_diferentes CHECK (avaliador_id <> avaliado_id),
    CONSTRAINT ck_avaliacao_nota CHECK (nota BETWEEN 1 AND 5),
    CONSTRAINT uq_avaliacao_contrato_participantes UNIQUE (contrato_id, avaliador_id, avaliado_id)
);

CREATE TABLE IF NOT EXISTS notificacao (
    id BIGSERIAL PRIMARY KEY,
    usuario_id BIGINT NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
    tipo SMALLINT NOT NULL,
    titulo VARCHAR(150) NOT NULL,
    mensagem TEXT NOT NULL,
    lida BOOLEAN NOT NULL DEFAULT FALSE,
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
