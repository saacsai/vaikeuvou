-- Convite em grupo + voucher — passo 4 de vaikeuvou_voucher_spec.md.
--
-- Quem convida (anfitrião) escolhe o DIA dentro da vigência/dias válidos da
-- promoção; amigos entram pelo link (token_convite) e precisam de conta. O
-- grupo inclui o anfitrião e trava no tamanho_grupo da promoção. Quando fecha,
-- nasce o codigo_voucher (o QR, só no perfil do anfitrião), válido só no dia
-- escolhido até 23h59 — página pública de validação, sem marcar como usado.
--
-- Decisões (Luciano, 2026-12-10): antes de fechar, amigo pode sair e o
-- anfitrião pode cancelar; depois de fechado, trava. O grupo fica preso à
-- promoção em que nasceu, mesmo se ela for trocada/encerrada depois. Um grupo
-- por anfitrião por Local por dia.

create table if not exists grupos_voucher (
  id                 uuid primary key default gen_random_uuid(),
  local_id           uuid not null references locals(id) on delete cascade,
  promocao_id        uuid not null references promocoes_local(id),
  anfitriao_user_id  uuid not null references users(id),
  dia                date not null,
  token_convite      text not null unique default replace(gen_random_uuid()::text, '-', ''),
  codigo_voucher     text unique,
  status             text not null default 'aberto' check (status in ('aberto', 'completo', 'cancelado')),
  completo_em        timestamptz,
  cancelado_em       timestamptz,
  created_at         timestamptz not null default now()
);

create unique index if not exists grupos_voucher_um_por_dia
  on grupos_voucher(anfitriao_user_id, local_id, dia) where status <> 'cancelado';
create index if not exists grupos_voucher_local_dia_idx on grupos_voucher(local_id, dia);

create table if not exists grupo_voucher_membros (
  grupo_id    uuid not null references grupos_voucher(id) on delete cascade,
  user_id     uuid not null references users(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (grupo_id, user_id)
);

create index if not exists grupo_voucher_membros_user_idx on grupo_voucher_membros(user_id);

-- Só o servidor (service role) lê/escreve — nada exposto pra anon.
alter table grupos_voucher enable row level security;
alter table grupo_voucher_membros enable row level security;

-- Entrar no grupo com trava: lock na linha do grupo pra duas confirmações
-- simultâneas não passarem do tamanho. Quem completa o grupo gera o voucher.
create or replace function entrar_grupo_voucher(p_grupo uuid, p_user uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  g        grupos_voucher%rowtype;
  v_tam    int;
  v_total  int;
begin
  select * into g from grupos_voucher where id = p_grupo for update;
  if not found then return 'nao_encontrado'; end if;
  if exists (select 1 from grupo_voucher_membros where grupo_id = p_grupo and user_id = p_user) then return 'ja_membro'; end if;
  if g.status = 'cancelado' then return 'cancelado'; end if;
  if g.status = 'completo' then return 'cheio'; end if;
  if g.dia < (now() at time zone 'America/Sao_Paulo')::date then return 'expirado'; end if;

  select tamanho_grupo into v_tam from promocoes_local where id = g.promocao_id;
  select count(*) into v_total from grupo_voucher_membros where grupo_id = p_grupo;
  if v_total >= v_tam then return 'cheio'; end if;

  insert into grupo_voucher_membros (grupo_id, user_id) values (p_grupo, p_user);

  if v_total + 1 >= v_tam then
    update grupos_voucher
       set status = 'completo', completo_em = now(),
           codigo_voucher = upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))
     where id = p_grupo;
    return 'completou';
  end if;
  return 'entrou';
end;
$$;

-- Sair (amigo) — só enquanto o grupo está aberto; o anfitrião cancela em vez de sair.
create or replace function sair_grupo_voucher(p_grupo uuid, p_user uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  g grupos_voucher%rowtype;
begin
  select * into g from grupos_voucher where id = p_grupo for update;
  if not found then return 'nao_encontrado'; end if;
  if g.anfitriao_user_id = p_user then return 'anfitriao'; end if;
  if g.status <> 'aberto' then return 'travado'; end if;
  delete from grupo_voucher_membros where grupo_id = p_grupo and user_id = p_user;
  if not found then return 'nao_membro'; end if;
  return 'saiu';
end;
$$;

-- As funções recebem p_user de fora — só o servidor pode chamar.
revoke execute on function entrar_grupo_voucher(uuid, uuid) from public, anon, authenticated;
revoke execute on function sair_grupo_voucher(uuid, uuid) from public, anon, authenticated;
grant execute on function entrar_grupo_voucher(uuid, uuid) to service_role;
grant execute on function sair_grupo_voucher(uuid, uuid) to service_role;
