-- Fase B2B2C (ver vaikeuvou_pivot_b2b2c_curadoria.md): hierarquia de papéis
-- (superadmin/curador/vendedor/responsavel_local/comum) + convite estrutural
-- como único caminho pra nascer um responsavel_local. Reverte o pipeline
-- Local=WordPress da migração anterior (supabase_migration_locals.sql) —
-- aquela tabela `locals` continua existindo e sendo usada, só muda quem
-- pode criá-la e como.

-- Papel de cada usuário. Default 'comum' não quebra nenhuma conta existente.
alter table users add column if not exists role text not null default 'comum'
  check (role in ('superadmin', 'curador', 'vendedor', 'responsavel_local', 'comum'));

-- Cadeia de delegação de PAPEL (curador→vendedor, superadmin→curador) — não
-- confundir com "quem convidou este Local", que é por Local
-- (locals.curador_user_id, ver abaixo), já que uma pessoa responsavel_local
-- pode ter sido convidada por vendedores diferentes em Locais diferentes.
alter table users add column if not exists delegado_por_user_id uuid references users(id);

-- `locals.curador_user_id` já existia (ver supabase_migration_locals.sql) —
-- reinterpretado aqui como "responsável DIRETO" (quem mandou o convite:
-- vendedor, ou o próprio curador se não houver vendedor envolvido). A cadeia
-- INDIRETA (curador do vendedor, superadmin do curador) não se duplica aqui,
-- sobe por `users.delegado_por_user_id` quando precisar de visão consolidada.
comment on column locals.curador_user_id is
  'Responsável direto: quem mandou o convite que originou este Local (vendedor ou curador). Cadeia indireta vive em users.delegado_por_user_id.';

-- Convite é o único caminho pra um Local nascer — não existe cadastro
-- autosserviço aberto. Local ainda não existe quando o convite é criado (só
-- nasce quando o convidado completa o cadastro); por isso local_id começa
-- nulo e é preenchido depois.
create table if not exists convites_local (
  id                 uuid primary key default gen_random_uuid(),
  token              uuid unique not null default gen_random_uuid(),
  criado_por_user_id uuid not null references users(id),
  nome_sugerido      text,
  cidade_sugerida    text,
  local_id           uuid references locals(id),
  usado_em           timestamptz,
  created_at         timestamptz not null default now()
);

create index if not exists convites_local_token_idx on convites_local(token);
