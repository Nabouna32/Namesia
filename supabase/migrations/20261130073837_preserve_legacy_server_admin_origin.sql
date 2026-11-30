create or replace function private.is_namesia_production_origin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select
    current_setting('request.headers', true)::jsonb ->> 'origin' is null
    or current_setting('request.headers', true)::jsonb ->> 'origin' = s.production_origin
  from public.namesia_settings s
  where s.id = 1;
$$;

comment on function private.is_namesia_production_origin() is
'Autorise les écritures administrateur depuis l’origine de production. Une requête serveur historique sans en-tête Origin reste autorisée pendant la migration progressive ; les requêtes navigateur depuis une Preview sont refusées.';
