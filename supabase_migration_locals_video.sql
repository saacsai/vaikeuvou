-- Vídeo do Local (reels gravado pelo curador ou que o próprio Local já tem —
-- ver vaikeuvou_voucher_spec.md). Só o link: YouTube/Shorts toca embutido na
-- página do Local (vertical), Instagram vira botão "Ver no Instagram" (embed
-- do Instagram é instável e exige token da Meta). Nada hospedado por nós.
alter table locals add column if not exists video_url text;
