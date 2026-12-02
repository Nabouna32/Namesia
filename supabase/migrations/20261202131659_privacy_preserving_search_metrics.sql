create table public.search_metrics_daily (
  metric_date date not null,
  event_type text not null check (event_type in ('search_performed','search_zero_results','search_result_clicked','search_reformulated')),
  event_count bigint not null default 0 check (event_count between 0 and 1000000),
  updated_at timestamptz not null default pg_catalog.now(),
  primary key (metric_date,event_type)
);
alter table public.search_metrics_daily enable row level security;
revoke all on table public.search_metrics_daily from public,anon,authenticated;
create or replace function private.increment_namesia_search_metric(p_event_type text)
returns void language plpgsql security definer set search_path = '' as $function$
declare v_today date := (pg_catalog.now() at time zone 'UTC')::date;
begin
  if (select private.is_namesia_production_origin()) is distinct from true then
    raise exception 'La mesure de recherche est réservée à l’origine de production.' using errcode='42501';
  end if;
  if p_event_type is null or p_event_type not in ('search_performed','search_zero_results','search_result_clicked','search_reformulated') then
    raise exception 'Type de mesure de recherche invalide.' using errcode='22023';
  end if;
  insert into public.search_metrics_daily as existing (metric_date,event_type,event_count) values (v_today,p_event_type,1)
  on conflict (metric_date,event_type) do update
  set event_count=case when existing.event_count>=1000000 then 1000000 else existing.event_count+1 end,
      updated_at=pg_catalog.now();
end;
$function$;
revoke all on function private.increment_namesia_search_metric(text) from public,anon,authenticated;
grant execute on function private.increment_namesia_search_metric(text) to anon,authenticated;
create or replace function public.increment_namesia_search_metric(p_event_type text)
returns void language sql security invoker set search_path = '' as $function$
  select private.increment_namesia_search_metric(p_event_type);
$function$;
revoke all on function public.increment_namesia_search_metric(text) from public;
grant execute on function public.increment_namesia_search_metric(text) to anon,authenticated;
create or replace function private.get_namesia_admin_search_metrics()
returns jsonb language plpgsql security definer set search_path = '' as $function$
declare
  v_user_id uuid := (select auth.uid());
  v_today date := (pg_catalog.now() at time zone 'UTC')::date;
begin
  if v_user_id is null or not exists(select 1 from private.admin_users a where a.user_id=v_user_id) then
    raise exception 'Accès administrateur requis.' using errcode='42501';
  end if;
  return pg_catalog.jsonb_build_object(
    'searchesLast30Days',(select coalesce(pg_catalog.sum(m.event_count),0)::bigint from public.search_metrics_daily m where m.metric_date between (v_today-29) and v_today and m.event_type='search_performed'),
    'zeroResultsLast30Days',(select coalesce(pg_catalog.sum(m.event_count),0)::bigint from public.search_metrics_daily m where m.metric_date between (v_today-29) and v_today and m.event_type='search_zero_results'),
    'resultClicksLast30Days',(select coalesce(pg_catalog.sum(m.event_count),0)::bigint from public.search_metrics_daily m where m.metric_date between (v_today-29) and v_today and m.event_type='search_result_clicked'),
    'reformulationsLast30Days',(select coalesce(pg_catalog.sum(m.event_count),0)::bigint from public.search_metrics_daily m where m.metric_date between (v_today-29) and v_today and m.event_type='search_reformulated'),
    'daily',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
      'date',pg_catalog.to_char(daily.day,'YYYY-MM-DD'),'searches',daily.searches,'zeroResults',daily.zero_results,
      'resultClicks',daily.result_clicks,'reformulations',daily.reformulations
    ) order by daily.day),'[]'::jsonb)
    from (
      select days.day,
        coalesce(pg_catalog.sum(m.event_count) filter(where m.event_type='search_performed'),0)::bigint as searches,
        coalesce(pg_catalog.sum(m.event_count) filter(where m.event_type='search_zero_results'),0)::bigint as zero_results,
        coalesce(pg_catalog.sum(m.event_count) filter(where m.event_type='search_result_clicked'),0)::bigint as result_clicks,
        coalesce(pg_catalog.sum(m.event_count) filter(where m.event_type='search_reformulated'),0)::bigint as reformulations
      from pg_catalog.generate_series((v_today-29)::timestamp,v_today::timestamp,interval '1 day') as days(day)
      left join public.search_metrics_daily m on m.metric_date=days.day::date
      group by days.day
    ) daily)
  );
end;
$function$;
revoke all on function private.get_namesia_admin_search_metrics() from public,anon,authenticated;
grant execute on function private.get_namesia_admin_search_metrics() to authenticated;
create or replace function public.get_namesia_admin_search_metrics()
returns jsonb language sql security invoker set search_path = '' as $function$
  select private.get_namesia_admin_search_metrics();
$function$;
revoke all on function public.get_namesia_admin_search_metrics() from public,anon;
grant execute on function public.get_namesia_admin_search_metrics() to authenticated;
comment on table public.search_metrics_daily is 'Compteurs quotidiens UTC agrégés de qualité de recherche. Aucun terme, compte, adresse IP, session, cookie ou page consultée n’est conservé.';
comment on function public.increment_namesia_search_metric(text) is 'Incrémente un compteur de recherche autorisé depuis l’origine de production, sans enregistrer de terme ni d’identifiant individuel.';
comment on function public.get_namesia_admin_search_metrics() is 'Retourne les compteurs agrégés de qualité de recherche sur 30 jours UTC, réservés aux administrateurs.';
notify pgrst,'reload schema';