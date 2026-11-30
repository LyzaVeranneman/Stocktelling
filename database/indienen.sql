-- Indienen: een ingediende maand kan het hotel niet meer wijzigen.
-- Plak alles in Supabase > SQL Editor > New query en klik op Run. Mag opnieuw uitgevoerd worden.
--
-- Wat dit doet:
--  * Heeft het hotel een maand ingediend (data.ingediend), dan weigert de database elke verdere
--    wijziging van die maand door het hotel. Hetzelfde voor het kassadeel (data.kassa.ingediend).
--  * Een hotel kan een indiening niet zelf ongedaan maken.
--  * Beheerders kunnen alles blijven wijzigen en een indiening heropenen.
-- Wat dit NIET doet: bestaande gegevens wijzigen.

begin;

-- Voorcontrole: stopt zonder iets te wijzigen als de database er anders uitziet.
do $$
begin
  if to_regclass('public.hotel_months') is null or to_regprocedure('public.is_editor()') is null then
    raise exception 'hotel_months of is_editor() niet gevonden. Er is niets gewijzigd.';
  end if;
end $$;

create or replace function public.hotel_months_submit_guard()
returns trigger language plpgsql set search_path = public as $$
declare
  via_kassa boolean := coalesce(current_setting('app.kassa_save', true), '') = 'on';
begin
  if is_editor() or auth.uid() is null then
    return new;   -- beheerder of SQL Editor: alles toegelaten
  end if;
  if via_kassa then
    if coalesce(old.data -> 'kassa' ->> 'ingediend', '') <> '' then
      raise exception 'De kassa van deze maand is ingediend en kan niet meer gewijzigd worden' using errcode = '42501';
    end if;
  else
    if coalesce(old.data ->> 'ingediend', '') <> '' then
      raise exception 'Deze maand is ingediend en kan niet meer gewijzigd worden' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists hotel_months_submit_guard on public.hotel_months;
create trigger hotel_months_submit_guard
  before update on public.hotel_months
  for each row execute function public.hotel_months_submit_guard();

commit;

-- Controle
select 'trigger' as soort, tgname::text as naam from pg_trigger where tgname = 'hotel_months_submit_guard';
