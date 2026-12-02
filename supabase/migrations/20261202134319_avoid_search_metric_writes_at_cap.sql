create or replace function private.increment_namesia_search_metric(p_event_type text)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_today date := (pg_catalog.now() at time zone 'UTC')::date;
begin
  if (select private.is_namesia_production_origin()) is distinct from true then
    raise exception 'La mesure de recherche est réservée à l’origine de production.'
      using errcode = '42501';
  end if;
  if p_event_type is null or p_event_type not in (
    'search_performed','search_zero_results','search_result_clicked','search_reformulated'
  ) then
    raise exception 'Type de mesure de recherche invalide.'
      using errcode = '22023';
  end if;
  insert into private.search_metrics_daily as existing (metric_date,event_type,event_count)
  values (v_today,p_event_type,1)
  on conflict (metric_date,event_type) do update
  set event_count = existing.event_count + 1,
      updated_at = pg_catalog.now()
  where existing.event_count < 1000000;
end;
$function$;

comment on function private.increment_namesia_search_metric(text) is
  'Incrémente un compteur de recherche agrégé depuis l’origine de production. Une fois le plafond quotidien atteint, aucune mise à jour supplémentaire n’est écrite.';

notify pgrst, 'reload schema';