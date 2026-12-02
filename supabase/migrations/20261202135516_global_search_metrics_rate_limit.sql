create table private.search_metrics_rate_limit (
  id smallint primary key check (id = 1),
  window_start timestamp without time zone not null,
  request_count integer not null check (request_count between 1 and 300),
  updated_at timestamp with time zone not null default pg_catalog.now()
);

alter table private.search_metrics_rate_limit enable row level security;

create policy search_metrics_rate_limit_no_direct_access
on private.search_metrics_rate_limit
for all
to anon, authenticated
using (false)
with check (false);

revoke all on table private.search_metrics_rate_limit from public, anon, authenticated;

comment on table private.search_metrics_rate_limit is
  'Compteur global UTC par minute pour borner les appels anonymes de mesure de recherche. Aucun identifiant individuel n’est conservé.';

create or replace function private.increment_namesia_search_metric(p_event_type text)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_today date := (pg_catalog.now() at time zone 'UTC')::date;
  v_window_start timestamp without time zone := pg_catalog.date_trunc('minute', pg_catalog.now() at time zone 'UTC');
  v_request_count integer;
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
  insert into private.search_metrics_rate_limit as existing (id,window_start,request_count)
  values (1,v_window_start,1)
  on conflict (id) do update
  set window_start = case when existing.window_start < excluded.window_start then excluded.window_start else existing.window_start end,
      request_count = case when existing.window_start < excluded.window_start then 1 else existing.request_count + 1 end,
      updated_at = pg_catalog.now()
  where existing.window_start < excluded.window_start or existing.request_count < 300
  returning request_count into v_request_count;
  if not found then
    raise exception 'Limite globale des mesures de recherche atteinte.'
      using errcode = 'P0001';
  end if;
  insert into private.search_metrics_daily as existing (metric_date,event_type,event_count)
  values (v_today,p_event_type,1)
  on conflict (metric_date,event_type) do update
  set event_count = existing.event_count + 1,
      updated_at = pg_catalog.now()
  where existing.event_count < 1000000;
end;
$function$;

notify pgrst, 'reload schema';