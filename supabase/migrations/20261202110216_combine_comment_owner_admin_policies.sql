drop policy name_comments_update_own_pending on public.name_comments;
drop policy name_comments_update_admin on public.name_comments;
drop policy name_comments_delete_own on public.name_comments;
drop policy name_comments_delete_admin on public.name_comments;

create policy name_comments_update_owner_or_admin
on public.name_comments
for update
to authenticated
using (
  (
    user_id = (select auth.uid())
    and (select private.is_namesia_production_origin())
  )
  or (
    exists (
      select 1
      from private.admin_users a
      where a.user_id = (select auth.uid())
    )
    and (select private.is_namesia_production_origin())
  )
)
with check (
  (
    user_id = (select auth.uid())
    and status = 'pending'
    and moderated_by is null
    and moderated_at is null
    and (select private.is_namesia_production_origin())
  )
  or (
    exists (
      select 1
      from private.admin_users a
      where a.user_id = (select auth.uid())
    )
    and (select private.is_namesia_production_origin())
  )
);

create policy name_comments_delete_owner_or_admin
on public.name_comments
for delete
to authenticated
using (
  (
    user_id = (select auth.uid())
    and (select private.is_namesia_production_origin())
  )
  or (
    exists (
      select 1
      from private.admin_users a
      where a.user_id = (select auth.uid())
    )
    and (select private.is_namesia_production_origin())
  )
);
