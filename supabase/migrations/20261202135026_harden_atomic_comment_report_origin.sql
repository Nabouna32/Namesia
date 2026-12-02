create or replace function public.reject_name_comment_report(p_report_id uuid)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_comment_id uuid;
begin
  if (select auth.uid()) is null
    or not exists (
      select 1
      from private.admin_users a
      where a.user_id = (select auth.uid())
    )
    or (select private.is_namesia_production_origin()) is distinct from true
  then
    raise exception 'Cette action est réservée à un administrateur en production.'
      using errcode = '42501';
  end if;

  select r.comment_id
  into v_comment_id
  from public.name_comment_reports r
  where r.id = p_report_id
    and r.status = 'pending'
  for update;

  if not found then
    return false;
  end if;

  update public.name_comments c
  set
    status = 'rejected',
    moderated_by = (select auth.uid()),
    moderated_at = pg_catalog.now()
  where c.id = v_comment_id;

  if not found then
    raise exception 'Le commentaire signalé n''est plus disponible.'
      using errcode = 'P0002';
  end if;

  update public.name_comment_reports r
  set
    status = 'reviewed',
    reviewed_by = (select auth.uid()),
    reviewed_at = pg_catalog.now()
  where r.id = p_report_id
    and r.status = 'pending';

  if not found then
    raise exception 'Le signalement a changé pendant son traitement.'
      using errcode = '40001';
  end if;

  return true;
end;
$function$;

revoke all on function public.reject_name_comment_report(uuid) from public, anon, authenticated;
grant execute on function public.reject_name_comment_report(uuid) to authenticated;