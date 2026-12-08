begin;

-- 0065_seed_missing_vehicle_statuses.sql
-- O enum vehicle_status ganhou valores na migration 0048 sem linhas
-- correspondentes em vehicle_statuses, quebrando o lookup do trigger.

insert into public.vehicle_statuses (code, name, sort_order, is_active) values
  ('cautelado_outra_obm',  'Cautelado em outra OBM', 4, true),
  ('em_baixa_patrimonial', 'Em baixa patrimonial',   5, true)
on conflict (lower(code)) do nothing;

commit;
