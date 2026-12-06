-- Fase A do pivô por cidade (ver plano em ~/.claude/plans, memória
-- vaikeuvou_pivot_cidades_bertioga.md): troca o login de OTP por WhatsApp
-- pra OAuth (Google/Facebook/TikTok) + email. Telefone deixa de ser
-- obrigatório e de ser a chave de identidade — vira campo de contato opcional
-- (continua útil pra aviso de última hora, só não é mais o login).
--
-- Reaproveita o padrão de users como tabela única de identidade (igual já é
-- hoje) e o padrão de colunas de token OAuth direto na tabela (igual
-- mp_access_token/mp_refresh_token já fazem pro Mercado Pago) — sem criar
-- tabela nova de "identities" separada, consistente com o resto do schema.

-- Telefone não é mais obrigatório.
ALTER TABLE users ALTER COLUMN phone DROP NOT NULL;

-- Email vira a chave de identidade nova. NULL múltiplo é permitido por UNIQUE
-- no Postgres, então usuários antigos sem email cadastrado não quebram nada.
ALTER TABLE users ADD CONSTRAINT users_email_unique UNIQUE (email);

-- Identidade de cada provedor OAuth — nullable, só preenchido se a pessoa
-- logou por aquele provedor específico (uma pessoa pode acumular mais de um
-- ao longo do tempo, não é exclusivo).
ALTER TABLE users ADD COLUMN IF NOT EXISTS google_id   TEXT UNIQUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS facebook_id TEXT UNIQUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS tiktok_id   TEXT UNIQUE;

-- rsvps.user_phone hoje é texto puro sem FK — qualquer identidade nova
-- (dedup, "meus convites", "você já confirmou") precisa de uma referência de
-- verdade. Backfill por telefone pros RSVPs existentes; dali pra frente
-- user_id é a chave usada no código, user_phone fica só histórico/exibição.
ALTER TABLE rsvps ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES users(id);

UPDATE rsvps r
SET user_id = u.id
FROM users u
WHERE r.user_phone = u.phone
  AND r.user_id IS NULL;

CREATE INDEX IF NOT EXISTS rsvps_user_id_idx ON rsvps (user_id);
