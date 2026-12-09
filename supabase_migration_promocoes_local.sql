-- Promoção do Local (desconto em grupo) — passo 3 de vaikeuvou_voucher_spec.md.
-- Uma promoção ATIVA por vez por Local (índice único parcial abaixo); as
-- encerradas ficam como histórico, porque os vouchers do passo 4 vão apontar
-- pra promoção que valia no dia.
create table if not exists promocoes_local (
  id                 uuid primary key default gen_random_uuid(),
  local_id           uuid not null references locals(id) on delete cascade,
  desconto_pct       int  not null check (desconto_pct between 1 and 100),
  -- Texto livre complementando o desconto ("na conta toda, exceto bebidas").
  regra              text,
  -- Inclui quem convida.
  tamanho_grupo      int  not null check (tamanho_grupo between 2 and 50),
  -- Por pessoa, em reais. Null = sem consumação mínima.
  consumacao_minima  numeric(10,2) check (consumacao_minima is null or consumacao_minima > 0),
  -- 0 = domingo ... 6 = sábado (mesmo padrão do Date.getDay()).
  dias_semana        int[] not null default '{0,1,2,3,4,5,6}',
  inicio             date not null,
  fim                date not null,
  ativa              boolean not null default true,
  criado_por         uuid references users(id),
  created_at         timestamptz not null default now(),
  encerrada_em       timestamptz,
  check (fim >= inicio),
  check (cardinality(dias_semana) > 0)
);

create unique index if not exists promocoes_local_uma_ativa
  on promocoes_local(local_id) where ativa;

-- Mesmo raciocínio de supabase_migration_locals_rls.sql: leitura pública só
-- da promoção ativa de Local ativo. Escrita só pelo servidor (service role).
alter table promocoes_local enable row level security;

create policy "promocoes_local_select_public" on promocoes_local
  for select to anon, authenticated
  using (ativa = true and exists (select 1 from locals l where l.id = local_id and l.ativo = true));
