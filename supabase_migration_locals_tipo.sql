-- Atração turística (praia, cachoeira, forte em Bertioga) e Guia turístico
-- (ver vaikeuvou_pivot_b2b2c_curadoria.md) reaproveitam 100% o schema de
-- Local — só precisam de um campo a mais pra distinguir o tipo. Mesma
-- mecânica de convite do curador em ambos os casos; a diferença real é só
-- cobrança (comercial é pago/negociado, atração é grátis em troca do Guia
-- trazer evento de passeio/pacote, cobrado como % de bilhetagem de sempre).
alter table locals add column if not exists tipo text not null default 'comercial'
  check (tipo in ('comercial', 'atracao'));

alter table convites_local add column if not exists tipo text not null default 'comercial'
  check (tipo in ('comercial', 'atracao'));
