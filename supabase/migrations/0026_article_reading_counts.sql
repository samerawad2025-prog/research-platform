-- ============================================================
-- 0026: reading counts for plain-language articles.
-- Run once in Supabase -> SQL Editor -> New query -> Run.
-- REQUIRES 0017 and 0021. Additive: no existing column, row, policy or
-- grant changes.
--
-- One total per article version, language, kind of arrival and count name
-- (lib/public/articleStats.js): how many readers saw the article, reached
-- the middle, finished it, went on to the study, and how they answered "Was
-- this clear?". No reader, address, time of reading or typed text is kept.
-- Repeats are stopped with the same one-way daily key as the page counts
-- (activity_dedup, 0017), which expires after two days.
--
-- A count is accepted only while that exact article version is published and
-- visible (knowledge_article), so an unpublished, restricted or withdrawn
-- record collects nothing. Rows are removed with their paper (cascade), so
-- admin_purge_paper needs no change.
--
-- Rollback:
--   begin;
--   drop function if exists public_record_article_event(text, int, text, text, text, text);
--   drop table if exists article_stats;
--   commit;
-- ============================================================

begin;

create table if not exists article_stats (
  paper_id uuid not null references papers(id) on delete cascade,
  version int not null check (version > 0),
  language text not null check (language in ('en', 'ar')),
  source text not null check (source in ('whatsapp', 'linkedin', 'social', 'link', 'invitation', 'search', 'internal', 'direct', 'other')),
  metric text not null check (metric in ('seen', 'half', 'completed', 'abstract', 'quote',
    'onward', 'to_study', 'share', 'submit', 'next',
    'clear_yes', 'clear_mostly', 'clear_no', 'why_words', 'why_long', 'why_finding', 'why_detail')),
  count bigint not null default 0 check (count >= 0),
  updated_at timestamptz not null default now(),
  primary key (paper_id, version, language, source, metric)
);
alter table article_stats enable row level security;
revoke all on table article_stats from anon, authenticated;

-- p_client is the server's keyed daily hash of the client, never an address.
-- Returns 'counted', 'duplicate' or 'not_eligible'.
create or replace function public_record_article_event(
  p_public_id text, p_version int, p_language text, p_metric text, p_source text, p_client text)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $fn$
declare
  v_article jsonb;
  v_paper uuid;
  v_group text;
  v_key text;
begin
  if coalesce(p_client, '') !~ '^[0-9a-f]{64}$'
     or coalesce(p_public_id, '') !~ '^[a-hjkmnp-z2-9]{12}$'
     or coalesce(p_language, '') not in ('en', 'ar') then
    raise exception 'invalid event';
  end if;
  v_article := knowledge_article(p_public_id);
  if v_article is null or (v_article->>'version')::int is distinct from p_version then
    return 'not_eligible';
  end if;
  select paper_id into v_paper from public_records where public_id = p_public_id;

  delete from activity_dedup where key in (
    select key from activity_dedup where created_at < now() - interval '2 days' limit 200);

  -- One clarity answer per reader, article and day, whichever it is.
  v_group := case when p_metric like 'clear\_%' then 'clear' else p_metric end;
  v_key := encode(digest(p_client || ':article:' || p_public_id || ':' || p_version || ':' || p_language
    || ':' || v_group || ':' || to_char(now() at time zone 'utc', 'YYYY-MM-DD'), 'sha256'), 'hex');
  insert into activity_dedup (key) values (v_key) on conflict do nothing;
  if not found then
    return 'duplicate';
  end if;
  insert into article_stats as a (paper_id, version, language, source, metric, count)
  values (v_paper, p_version, p_language, p_source, p_metric, 1)
  on conflict (paper_id, version, language, source, metric) do update set count = a.count + 1, updated_at = now();
  return 'counted';
end;
$fn$;

revoke all on function public_record_article_event(text, int, text, text, text, text) from public, anon, authenticated, service_role;
grant execute on function public_record_article_event(text, int, text, text, text, text) to service_role;

commit;
