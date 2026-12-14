begin;

-- 0068_autoheal_state_id_triggers.sql
-- Torna os triggers de *_id tolerantes e autocuráveis:
--  * lookup por code case-insensitive;
--  * em INSERT sem correspondência, cria a linha catálogo faltante;
--  * em UPDATE sem correspondência, preserva o valor anterior.

create or replace function public.set_vehicle_state_status_ids()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.conservation_state is not null then
    select id into new.conservation_state_id
    from public.vehicle_conservation_states
    where lower(code) = lower(new.conservation_state::text)
    limit 1;
  end if;

  if new.conservation_state_id is null and new.conservation_state is not null then
    insert into public.vehicle_conservation_states (code, name, sort_order, is_active)
    values (new.conservation_state::text, new.conservation_state::text, 90, true)
    on conflict (lower(code)) do nothing
    returning id into new.conservation_state_id;

    if new.conservation_state_id is null then
      select id into new.conservation_state_id
      from public.vehicle_conservation_states
      where lower(code) = lower(new.conservation_state::text)
      limit 1;
    end if;
  end if;

  if new.conservation_state_id is null and old.conservation_state_id is not null then
    new.conservation_state_id := old.conservation_state_id;
  end if;

  if new.status is not null then
    select id into new.status_id
    from public.vehicle_statuses
    where lower(code) = lower(new.status::text)
    limit 1;
  end if;

  if new.status_id is null and new.status is not null then
    insert into public.vehicle_statuses (code, name, sort_order, is_active)
    values (new.status::text, new.status::text, 90, true)
    on conflict (lower(code)) do nothing
    returning id into new.status_id;

    if new.status_id is null then
      select id into new.status_id
      from public.vehicle_statuses
      where lower(code) = lower(new.status::text)
      limit 1;
    end if;
  end if;

  if new.status_id is null and old.status_id is not null then
    new.status_id := old.status_id;
  end if;

  return new;
end;
$$;

create or replace function public.set_equipment_state_ids()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.conservation_state is not null then
    select id into new.conservation_state_id
    from public.vehicle_conservation_states
    where lower(code) = lower(new.conservation_state::text)
    limit 1;
  end if;

  if new.conservation_state_id is null and new.conservation_state is not null then
    insert into public.vehicle_conservation_states (code, name, sort_order, is_active)
    values (new.conservation_state::text, new.conservation_state::text, 90, true)
    on conflict (lower(code)) do nothing
    returning id into new.conservation_state_id;

    if new.conservation_state_id is null then
      select id into new.conservation_state_id
      from public.vehicle_conservation_states
      where lower(code) = lower(new.conservation_state::text)
      limit 1;
    end if;
  end if;

  if new.conservation_state_id is null and old.conservation_state_id is not null then
    new.conservation_state_id := old.conservation_state_id;
  end if;

  return new;
end;
$$;

commit;
