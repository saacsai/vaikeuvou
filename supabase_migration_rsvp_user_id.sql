-- Fase A (continuação) do pivô por cidade: rsvps.user_id e rsvp_pendentes.user_id
-- já existem/foram preparados, mas o código ainda gravava e consultava só por
-- user_phone. Login OAuth (Google/TikTok/Facebook) não garante telefone — sem
-- isso, "/meus-convites" e "você já confirmou" ficam quebrados pra quem logou
-- só por rede social. vkv_confirmar_rsvp ganha o parâmetro novo no final, com
-- default — não quebra nenhuma chamada existente.

alter table rsvp_pendentes
  add column if not exists user_id uuid references users(id);

create or replace function vkv_confirmar_rsvp(
  p_event_id uuid,
  p_user_name text,
  p_user_phone text,
  p_parent_rsvp_id uuid default null,
  p_pago boolean default false,
  p_valor_pago numeric default null,
  p_mp_payment_id text default null,
  p_vai_levar_produto boolean default false,
  p_user_id uuid default null
) returns rsvps
language plpgsql
security definer
set search_path = public
as $$
declare
  v_max integer;
  v_count integer;
  v_rsvp rsvps;
begin
  perform 1 from events where id = p_event_id for update;

  select vagas_maximas into v_max from events where id = p_event_id;

  if v_max is not null then
    select count(*) into v_count from rsvps where event_id = p_event_id;
    if v_count >= v_max then
      raise exception 'evento_lotado' using errcode = 'P0001';
    end if;
  end if;

  insert into rsvps (event_id, user_name, user_phone, parent_rsvp_id, pago, valor_pago, mp_payment_id, vai_levar_produto, user_id)
  values (p_event_id, p_user_name, p_user_phone, p_parent_rsvp_id, p_pago, p_valor_pago, p_mp_payment_id, p_vai_levar_produto, p_user_id)
  returning * into v_rsvp;

  return v_rsvp;
end;
$$;
