-- `locals` foi criada numa migração avulsa (supabase_migration_locals.sql) e
-- nunca ganhou RLS nem policy de leitura pública — diferente de events/rsvps,
-- que já tinham isso desde o schema original (supabase_schema.sql). Sem
-- isso, a página pública do Local/Home (que lê com a chave anon) nunca vê
-- nada, mesmo com dado real no banco.
alter table locals enable row level security;

create policy "locals_select_public" on locals
  for select to anon, authenticated
  using (ativo = true);
