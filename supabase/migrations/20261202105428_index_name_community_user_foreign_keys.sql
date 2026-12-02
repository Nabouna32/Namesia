create index name_ratings_user_id_idx on public.name_ratings (user_id);
create index name_comments_user_id_idx on public.name_comments (user_id);
create index name_comment_reports_reporter_id_idx on public.name_comment_reports (reporter_id);
create index name_comments_moderated_by_idx on public.name_comments (moderated_by);
create index name_comment_reports_reviewed_by_idx on public.name_comment_reports (reviewed_by);
