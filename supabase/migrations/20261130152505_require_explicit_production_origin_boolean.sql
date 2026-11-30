create or replace function private.is_namesia_production_origin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select
    current_setting('request.headers', true)::jsonb ->> 'origin' is not null
    and current_setting('request.headers', true)::jsonb ->> 'origin' = s.production_origin
  from public.namesia_settings s
  where s.id = 1;
$$;

comment on function private.is_namesia_production_origin() is
'Autorise les écritures administrateur uniquement lorsque l’en-tête Origin est présent et correspond exactement à l’origine de production. Une requête sans en-tête Origin ou depuis une Preview est refusée.';
