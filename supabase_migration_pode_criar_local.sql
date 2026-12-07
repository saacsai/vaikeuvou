-- Criar Local vira cobrado (com abono negociado caso a caso — ex: hotel
-- isento 1 ano em troca de banner). Por isso não pode ser autosserviço
-- aberto a qualquer perfil, como RECOMENDADO E CORRIGIDO em 2026-12-07 — só
-- quem foi indicado pelo curador (controle manual do admin, mesmo padrão já
-- usado em pode_criar_post pro editorial).
alter table users add column if not exists pode_criar_local boolean not null default false;
