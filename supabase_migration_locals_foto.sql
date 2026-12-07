-- Local agora é página real (ver vaikeuvou_pivot_b2b2c_curadoria.md) e
-- precisa de uma foto de capa. Sem pipeline de upload ainda — link simples,
-- mesmo padrão já usado pro campo `link` (Instagram/site) — dono cola o
-- link de uma foto que já tem em algum lugar (Drive, Instagram etc.).
alter table locals add column if not exists foto_url text;
