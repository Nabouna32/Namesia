create extension if not exists pg_cron with schema pg_catalog;

grant usage on schema cron to postgres;
grant all privileges on all tables in schema cron to postgres;

select cron.schedule(
  'namesia-purge-user-name-history',
  '0 3 * * *',
  $job$
    delete from public.user_name_history
    where last_viewed_at < pg_catalog.now() - interval '30 days';
  $job$
);
