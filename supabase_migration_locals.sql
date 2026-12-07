-- Fase B do pivô por cidade (ver vaikeuvou_pivot_cidades_bertioga.md): Local
-- como entidade. Decisão de arquitetura (2026-12-07, discutida com Luciano):
-- o Local NÃO ganha página própria no Next.js — ele É um post do WordPress
-- (vaikeuvou.app), escrito pelo mesmo pipeline que já existe (blog_briefs →
-- IA → aprovação manual → publicação), e a resenha é o comentário nativo do
-- post. Diretório por cidade é tag/categoria do WordPress (mesmo mecanismo
-- do widget de Destinos em app/embed/destinos, tag #SouFã), não rota nova
-- aqui. `locals` é só a ponte fina: liga o post publicado a um usuário do
-- nosso sistema (dono/curador) e permite um evento (que é 100% Next.js/
-- Supabase: RSVP, pagamento) apontar pra dentro de um Local.

create table if not exists locals (
  id             uuid primary key default gen_random_uuid(),
  slug           text unique not null,
  nome           text not null,
  cidade         text,
  categoria      text,
  descricao      text,
  endereco       text,
  contato        text,
  horario        text,
  link           text,
  dono_user_id   uuid not null references users(id),
  curador_user_id uuid references users(id),
  parent_local_id uuid references locals(id),
  wp_post_id     bigint,
  wp_post_url    text,
  edit_token     uuid not null default gen_random_uuid(),
  ativo          boolean not null default false,
  created_at     timestamptz not null default now()
);

create index if not exists locals_cidade_idx on locals(cidade);
create index if not exists locals_dono_user_id_idx on locals(dono_user_id);

-- Evento pode pendurar dentro de um Local (ex: "Happy Hour da Galera" dentro
-- de "Bar Bertioga") — nullable, evento continua existindo sozinho sem isso.
alter table events add column if not exists local_id uuid references locals(id);

-- blog_briefs ganha o tipo 'Local' — mesma fila editorial que #VamoAí/
-- #Tendeu/etc já usam, processamento continua manual via Claude Code.
-- Mantém os tipos já existentes (SouFa, Revisar — ver
-- supabase_blog_briefs_soufa.sql) que essa migração teria apagado se só
-- repetisse os 4 originais.
alter table blog_briefs drop constraint if exists blog_briefs_tipo_check;
alter table blog_briefs add constraint blog_briefs_tipo_check
  check (tipo in ('VaikeuFui', 'Tendeu', 'ProntoFalei', 'VamoAi', 'Revisar', 'SouFa', 'Local'));
