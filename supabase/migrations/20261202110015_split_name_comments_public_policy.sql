drop policy name_comments_select_published_own_or_admin on public.name_comments;

create policy name_comments_select_public_published
on public.name_comments
for select
to anon
using (
  status = 'published'
  and exists (
    select 1
    from public.name_profiles p
    where p.name_id = name_comments.name_id
      and p.status = 'publie'
      and p.published_at is not null
  )
);

create policy name_comments_select_authenticated
on public.name_comments
for select
to authenticated
using (
  (
    status = 'published'
    and exists (
      select 1
      from public.name_profiles p
      where p.name_id = name_comments.name_id
        and p.status = 'publie'
        and p.published_at is not null
    )
  )
  or user_id = (select auth.uid())
  or exists (
    select 1
    from private.admin_users a
    where a.user_id = (select auth.uid())
  )
);
