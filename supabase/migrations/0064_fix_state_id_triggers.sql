begin;

-- 0064_fix_state_id_triggers.sql
-- Mantém conservation_state_id/status_id quando o lookup por code não
-- encontra correspondência, em vez de sobrescrever com null. Isso evita
-- violação de NOT NULL em UPDATEs indiretos (ex.: on delete set null de
-- created_by/updated_by ao excluir um usuário).

create or replace function public.set_vehicle_state_status_ids()
returns trigger
language plpgsql
as $$
begin
  if new.conservation_state is not null then
    select id into new.conservation_state_id
    from public.vehicle_conservation_states
    where code = new.conservation_state::text
    limit 1;
  end if;

  if new.conservation_state_id is null and old.conservation_state_id is not null then
    new.conservation_state_id := old.conservation_state_id;
  end if;

  if new.status is not null then
    select id into new.status_id
    from public.vehicle_statuses
    where code = new.status::text
    limit 1;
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
as $$
begin
  if new.conservation_state is not null then
    select id into new.conservation_state_id
    from public.vehicle_conservation_states
    where code = new.conservation_state::text
    limit 1;
  end if;

  if new.conservation_state_id is null and old.conservation_state_id is not null then
    new.conservation_state_id := old.conservation_state_id;
  end if;

  return new;
end;
$$;

commit;
