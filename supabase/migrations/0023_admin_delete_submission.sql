-- ============================================================
-- Migration 0023: administrators can delete a submission.
--
-- Founder request of 12 December 2026: an administrator can delete a
-- submitted research record from the review area, not only decline it.
--
-- Two stages, because one mistaken click must not destroy a researcher's
-- deposit:
--   1. Delete (admin_delete_paper). Immediate and reversible for 30 days.
--      The record leaves the review queue, duplicate checks, every public
--      path (publication_eligibility refuses it: page, file, catalogue,
--      sitemap, citation, counts, reader, comparison) and every staff path
--      (admin_require_access refuses it). The private confirmation link
--      stops working at once: its hash is moved aside, and moved back on
--      restore. Files and rows are kept, untouched.
--   2. Permanent removal (admin_purge_prepare + storage removal by the
--      server + admin_purge_paper). After the 30 days, or earlier when an
--      administrator asks for it explicitly. The stored files, the paper,
--      its extraction runs, review history, documents, approvals, reader
--      permission, articles, public identifier, counts, acceptance record
--      and any researcher left with no other research are removed. What
--      remains is one audit event saying who deleted what and when: ids,
--      dates, the reason code, the file's SHA-256 and size, and the
--      non-personal acceptance facts (agreement version and hash, time,
--      claimed role, setting). No title, abstract, name or contact detail.
--
-- The append-only rule on review notes, approvals and reader permissions
-- gets exactly one exception: rows of a paper that is deleted AND whose
-- permanent removal has started, inside admin_purge_paper. The audit log
-- itself stays append-only without exception; its link to papers becomes
-- a plain id so that it can outlive the paper.
--
-- Requires 0015, 0016, 0017 and 0021. Idempotent. Additive for every
-- existing row: no record is deleted, changed or hidden by applying it.
-- Every new function is executable by service_role only.
--
-- Also closes the advisor finding of 2026-12-12: the trigger function
-- stamp_submission_extraction_policy() kept EXECUTE for anon and
-- authenticated through Supabase's default grants.
-- ============================================================

begin;

-- ------------------------------------------------------------
-- Deletion state on the paper.
-- ------------------------------------------------------------
alter table papers add column if not exists deleted_at timestamptz;
alter table papers add column if not exists deleted_by uuid;
alter table papers add column if not exists deletion_reason text;
alter table papers add column if not exists deleted_token_hash text;
alter table papers add column if not exists purge_started_at timestamptz;
alter table papers drop constraint if exists papers_deletion_reason_check;
alter table papers add constraint papers_deletion_reason_check
  check (deletion_reason is null or deletion_reason in ('test_or_duplicate', 'not_research', 'submitter_request', 'other'));
alter table papers drop constraint if exists papers_deletion_state_check;
alter table papers add constraint papers_deletion_state_check
  check (deleted_at is not null
         or (deleted_by is null and deletion_reason is null and deleted_token_hash is null and purge_started_at is null));
create index if not exists papers_deleted_at on papers (deleted_at) where deleted_at is not null;

-- One place for the window, so the database and the interface agree.
create or replace function paper_deletion_retention()
returns interval
language sql
immutable
set search_path = public
as $fn$
  select interval '30 days'
$fn$;

-- ------------------------------------------------------------
-- The audit log outlives the paper: its paper_id becomes a plain id.
-- (An ON DELETE action would be an UPDATE, which the log refuses.)
-- ------------------------------------------------------------
do $fk$
declare
  c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.admin_audit_events'::regclass and contype = 'f'
      and confrelid = 'public.papers'::regclass
  loop
    execute format('alter table admin_audit_events drop constraint %I', c.conname);
  end loop;
end $fk$;

-- ------------------------------------------------------------
-- Append-only, except inside the permanent removal of a deleted paper.
-- ------------------------------------------------------------
create or replace function refuse_change_unless_purging()
returns trigger
language plpgsql
set search_path = public
as $fn$
begin
  if tg_op = 'DELETE'
     and nullif(current_setting('sarp.purging_paper', true), '') = old.paper_id::text
     and exists (select 1 from papers where id = old.paper_id and deleted_at is not null and purge_started_at is not null) then
    return old;
  end if;
  raise exception '% is append-only', tg_table_name;
end;
$fn$;

drop trigger if exists review_notes_no_change on review_notes;
create trigger review_notes_no_change
  before update or delete on review_notes
  for each row execute function refuse_change_unless_purging();
drop trigger if exists review_approvals_no_change on review_approvals;
create trigger review_approvals_no_change
  before update or delete on review_approvals
  for each row execute function refuse_change_unless_purging();
drop trigger if exists knowledge_permissions_immutable on knowledge_permissions;
create trigger knowledge_permissions_immutable
  before update or delete on knowledge_permissions
  for each row execute function refuse_change_unless_purging();

-- ------------------------------------------------------------
-- Existing functions, each with one change: a deleted paper is closed to
-- staff, excluded from the queue and duplicate checks, and never public.
-- ------------------------------------------------------------
create or replace function admin_require_access(p_actor uuid, p_paper uuid)
returns text
language plpgsql
stable
security definer
set search_path = public
as $fn$
declare
  v_role text := admin_actor_role(p_actor);
begin
  if v_role is null then
    raise exception 'admin:forbidden';
  end if;
  if v_role = 'administrator' then
    if not exists (select 1 from papers where id = p_paper and deleted_at is null) then
      raise exception 'admin:not_found';
    end if;
    return v_role;
  end if;
  -- A deleted submission is closed to volunteers too, and looks like any
  -- other submission they cannot open.
  if exists (select 1 from papers where id = p_paper and deleted_at is not null) then
    raise exception 'admin:forbidden';
  end if;
  if not exists (select 1 from review_assignments
                 where paper_id = p_paper and volunteer_id = p_actor and ended_at is null) then
    raise exception 'admin:forbidden';
  end if;
  if not admin_has_acknowledged(p_actor) then
    raise exception 'admin:confidentiality_required';
  end if;
  return v_role;
end;
$fn$;

create or replace function review_duplicates(p_paper uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $fn$
declare
  me papers%rowtype;
  rec record;
  v_score numeric;
  v_exact boolean;
  v_out jsonb := '[]'::jsonb;
begin
  select * into me from papers where id = p_paper;
  if not found then
    return v_out;
  end if;
  for rec in
    select o.id, o.title, o.title_ar, o.year, o.file_sha256, o.created_at, coalesce(rv.status, 'pending') as status
    from papers o left join paper_reviews rv on rv.paper_id = o.id
    where o.id <> p_paper and o.deleted_at is null
  loop
    v_exact := me.file_sha256 is not null and rec.file_sha256 = me.file_sha256;
    v_score := greatest(
      token_jaccard(title_tokens(me.title), title_tokens(rec.title)),
      token_jaccard(title_tokens(me.title_ar), title_tokens(rec.title_ar)),
      token_jaccard(title_tokens(me.title), title_tokens(rec.title_ar)),
      token_jaccard(title_tokens(me.title_ar), title_tokens(rec.title)));
    if v_exact or (v_score >= 0.75 and (me.year is null or rec.year is null or abs(me.year - rec.year) <= 1)) then
      v_out := v_out || jsonb_build_object(
        'paper_id', rec.id, 'kind', case when v_exact then 'same_file' else 'similar_title' end,
        'score', round(case when v_exact then 1 else v_score end, 2),
        'title', coalesce(rec.title, rec.title_ar), 'year', rec.year, 'status', rec.status,
        'submitted_at', rec.created_at);
    end if;
  end loop;
  return v_out;
end;
$fn$;

create or replace function publication_eligibility(p_paper uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, extensions
as $fn$
declare
  p papers%rowtype;
  r paper_reviews%rowtype;
  a review_approvals%rowtype;
  inst institutions%rowtype;
  d document_versions%rowtype;
  v_reasons text[] := '{}';
  v_full_reasons text[] := '{}';
  v_valid boolean := false;
  v_meta jsonb;
  v_evi jsonb;
  v_embargo_active boolean := false;
  v_record boolean;
  v_full boolean := false;
  v_restricted boolean;
begin
  select * into p from papers where id = p_paper;
  if not found then
    return jsonb_build_object('paper_id', p_paper, 'exists', false, 'review_approved', false,
      'record_public', false, 'abstract_public', false, 'fulltext_public', false,
      'reasons', jsonb_build_array('not_found'), 'fulltext_reasons', jsonb_build_array('not_found'));
  end if;
  select * into r from paper_reviews where paper_id = p_paper;
  v_restricted := coalesce((select active from release_restrictions where key = 'fulltext_legal_advice'), true);
  -- Migration 0023: a deleted submission is refused on every public path,
  -- whatever its approval, from the moment it is deleted.
  if p.deleted_at is not null then
    v_reasons := array_append(v_reasons, 'deleted');
  end if;

  if r.paper_id is null or r.status <> 'approved' then
    v_reasons := array_append(v_reasons, 'not_approved');
  else
    select * into a from review_approvals where paper_id = p_paper order by approved_at desc, id desc limit 1;
    if not found then
      v_reasons := array_append(v_reasons, 'no_approval_record');
    else
      v_valid := true;
      if a.content_fingerprint is distinct from review_content_fingerprint(p_paper) then
        v_valid := false; v_reasons := array_append(v_reasons, 'content_changed_since_approval');
      end if;
      if a.institution_id is distinct from r.institution_id or a.academic_unit_id is distinct from r.academic_unit_id then
        v_valid := false; v_reasons := array_append(v_reasons, 'institution_mapping_changed_since_approval');
      end if;
      v_meta := review_metadata_check(p_paper);
      if not (v_meta->>'ok')::boolean then
        v_valid := false; v_reasons := array_append(v_reasons, 'metadata_incomplete');
      end if;
      v_evi := review_permission_evidence(p_paper);
      if not (v_evi->>'ok')::boolean or v_evi->>'setting' is distinct from a.publication_setting then
        v_valid := false; v_reasons := array_append(v_reasons, 'permission_evidence_changed');
      end if;
      if v_evi->>'claimed_role' = 'authorized_depositor' and r.authority_verified_at is null then
        v_valid := false; v_reasons := array_append(v_reasons, 'authority_unverified');
      end if;
      if exists (select 1 from review_issues i where i.suspends_approval_id = a.id and i.blocking) then
        v_valid := false; v_reasons := array_append(v_reasons, 'blocking_issue_since_approval');
      end if;
    end if;
  end if;
  -- Any open blocking issue refuses every public use, whatever the approval.
  if exists (select 1 from review_issues i where i.paper_id = p_paper and i.state = 'open' and i.blocking) then
    v_reasons := array_append(v_reasons, 'blocking_issue_open');
  end if;

  if a.id is not null then
    select * into inst from institutions where id = a.institution_id;
    if not coalesce(inst.public_collection_eligible, false) then v_reasons := array_append(v_reasons, 'institution_not_eligible'); end if;
  elsif r.institution_id is not null then
    select * into inst from institutions where id = r.institution_id;
  end if;
  if r.withdrawn_at is not null then v_reasons := array_append(v_reasons, 'withdrawn'); end if;
  v_embargo_active := r.embargo_until is not null and r.embargo_until > current_date;
  if v_embargo_active then v_reasons := array_append(v_reasons, 'embargo'); end if;

  v_record := v_valid and cardinality(v_reasons) = 0;

  if not v_record then
    v_full_reasons := v_reasons;
  elsif a.publication_setting <> 'record_abstract_fulltext' then
    v_full_reasons := array_append(v_full_reasons, 'setting_is_record_abstract');
  else
    select * into d from document_versions where id = a.dissemination_version_id;
    if not found or d.state <> 'approved' or d.sha256 is distinct from a.dissemination_sha256 then
      v_full_reasons := array_append(v_full_reasons, 'dissemination_copy_not_approved');
    end if;
    if v_restricted then v_full_reasons := array_append(v_full_reasons, 'fulltext_legal_condition_pending'); end if;
    v_full := cardinality(v_full_reasons) = 0;
  end if;

  return jsonb_build_object(
    'paper_id', p_paper, 'exists', true,
    'review_approved', v_valid,
    'record_public', v_record, 'abstract_public', v_record, 'fulltext_public', v_full,
    'reasons', to_jsonb(v_reasons), 'fulltext_reasons', to_jsonb(v_full_reasons),
    'setting', a.publication_setting, 'approval_id', a.id,
    'dissemination_version_id', case when v_full then a.dissemination_version_id end,
    'restrictions', jsonb_build_object(
      'institution_eligible', coalesce(inst.public_collection_eligible, false),
      'withdrawn', r.withdrawn_at is not null,
      'embargo_until', r.embargo_until, 'embargo_active', v_embargo_active,
      'fulltext_legal_condition_active', v_restricted));
end;
$fn$;

create or replace function admin_queue(p_actor uuid, p_filters jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $fn$
declare
  v_role text := admin_actor_role(p_actor);
  v_status text := coalesce(nullif(p_filters->>'status', ''), 'any');
  v_inst text := coalesce(nullif(p_filters->>'institution', ''), 'any');
  v_conf text := coalesce(nullif(p_filters->>'confirmed', ''), 'any');
  v_mine boolean := coalesce((p_filters->>'mine')::boolean, false);
  v_q text := nullif(btrim(coalesce(p_filters->>'q', '')), '');
  v_limit int := least(greatest(coalesce((p_filters->>'limit')::int, 50), 1), 100);
  v_offset int := greatest(coalesce((p_filters->>'offset')::int, 0), 0);
  v_total int;
  v_items jsonb;
  v_ids uuid[];
  v_id uuid;
begin
  if v_role is null then
    raise exception 'admin:forbidden';
  end if;
  if v_status not in ('any', 'pending', 'needs_changes', 'reviewed', 'approved', 'declined', 'withdrawn')
     or v_conf not in ('any', 'yes', 'no') then
    raise exception 'admin:invalid_input';
  end if;
  if v_role = 'volunteer' then
    if not admin_has_acknowledged(p_actor) then
      raise exception 'admin:confidentiality_required';
    end if;
    v_mine := true;
  else
    insert into paper_reviews (paper_id) select p.id from papers p where not exists (select 1 from paper_reviews r where r.paper_id = p.id);
    for v_id in select paper_id from paper_reviews where institution_basis is null loop
      perform admin_ensure_review(v_id);
    end loop;
    for v_id in select paper_id from paper_reviews where status = 'approved' loop
      perform review_log_material_change(v_id);
    end loop;
  end if;

  select coalesce(array_agg(p.id order by p.created_at desc, p.id), '{}'::uuid[]) into v_ids
  from papers p join paper_reviews r on r.paper_id = p.id
  where p.deleted_at is null
    and (v_status = 'any' or r.status = v_status)
    and (v_conf = 'any' or (v_conf = 'yes') = (p.metadata_confirmed_at is not null))
    and (v_inst = 'any'
         or (v_inst = 'unresolved' and r.institution_id is null)
         or r.institution_id::text = v_inst)
    and (not v_mine or exists (select 1 from review_assignments a where a.paper_id = p.id and a.volunteer_id = p_actor and a.ended_at is null))
    and (v_q is null or coalesce(p.title, '') ilike '%' || v_q || '%' or coalesce(p.title_ar, '') ilike '%' || v_q || '%');
  v_total := cardinality(v_ids);

  select coalesce(jsonb_agg(jsonb_build_object(
    'paper_id', p.id, 'submitted_at', p.created_at, 'title', p.title, 'title_ar', p.title_ar, 'year', p.year,
    'university', p.university, 'document_type', p.document_type,
    'states', jsonb_build_object(
      'submitted', true, 'confirmed', p.metadata_confirmed_at is not null, 'reviewed', r.status <> 'pending',
      'publication_approved', coalesce((publication_eligibility(p.id)->>'review_approved')::boolean, false)),
    'status', r.status,
    'institution', jsonb_build_object('id', r.institution_id, 'name_en', i.name_en, 'name_ar', i.name_ar,
                                      'eligible', coalesce(i.public_collection_eligible, false), 'basis', r.institution_basis),
    'evidence_basis', review_permission_evidence(p.id)->>'basis',
    'setting', review_permission_evidence(p.id)->>'setting',
    'claimed_role', review_permission_evidence(p.id)->>'claimed_role',
    'missing_count', jsonb_array_length(review_metadata_check(p.id)->'missing'),
    'exact_duplicates', (select count(*) from papers o where o.id <> p.id and o.deleted_at is null and p.file_sha256 is not null and o.file_sha256 = p.file_sha256),
    'assigned', (select count(*) from review_assignments a where a.paper_id = p.id and a.ended_at is null),
    'withdrawn', r.withdrawn_at is not null, 'embargo_until', r.embargo_until
  ) order by pg.ord), '[]'::jsonb)
  into v_items
  from unnest(v_ids[v_offset + 1 : v_offset + v_limit]) with ordinality as pg(paper_id, ord)
  join papers p on p.id = pg.paper_id
  join paper_reviews r on r.paper_id = p.id
  left join institutions i on i.id = r.institution_id;

  return jsonb_build_object('total', v_total, 'limit', v_limit, 'offset', v_offset, 'items', v_items, 'role', v_role);
end;
$fn$;

-- ------------------------------------------------------------
-- What a deletion would remove, for the confirmation step. Counts and the
-- title only: no contact detail, path or note text.
-- ------------------------------------------------------------
create or replace function admin_deletion_preview(p_actor uuid, p_paper uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $fn$
declare
  p papers%rowtype;
begin
  perform admin_require_role(p_actor, array['administrator']);
  perform admin_require_access(p_actor, p_paper);
  select * into p from papers where id = p_paper;
  return jsonb_build_object(
    'paper_id', p.id, 'title', p.title, 'title_ar', p.title_ar, 'year', p.year, 'submitted_at', p.created_at,
    'file_extension', lower((regexp_match(p.file_path, '\.(pdf|docx)$', 'i'))[1]),
    'review_status', (select status from paper_reviews where paper_id = p_paper),
    'record_public', coalesce((publication_eligibility(p_paper)->>'record_public')::boolean, false),
    'retention_days', extract(day from paper_deletion_retention())::int,
    'purge_after', now() + paper_deletion_retention(),
    'removes', jsonb_build_object(
      'files', (select count(distinct x) from (
                  select p.file_path as x
                  union all select storage_path from document_versions where paper_id = p_paper) f where x is not null),
      'authors', (select count(*) from paper_researchers where paper_id = p_paper),
      'extraction_runs', (select count(*) from ai_generations where paper_id = p_paper),
      'notes', (select count(*) from review_notes where paper_id = p_paper),
      'issues', (select count(*) from review_issues where paper_id = p_paper),
      'approvals', (select count(*) from review_approvals where paper_id = p_paper),
      'article_versions', (select count(*) from article_versions v join articles a on a.id = v.article_id where a.paper_id = p_paper),
      'reader_permission', exists (select 1 from knowledge_permissions where paper_id = p_paper),
      'public_address', exists (select 1 from public_records where paper_id = p_paper)));
end;
$fn$;

-- Stage 1: delete. Reversible until permanent removal starts.
create or replace function admin_delete_paper(p_actor uuid, p_paper uuid, p_reason text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $fn$
declare
  p papers%rowtype;
  v_was_public boolean;
  v_after timestamptz := now() + paper_deletion_retention();
begin
  perform admin_require_role(p_actor, array['administrator']);
  if p_reason is null or p_reason not in ('test_or_duplicate', 'not_research', 'submitter_request', 'other') then
    raise exception 'admin:invalid_input';
  end if;
  select * into p from papers where id = p_paper for update;
  if not found then
    raise exception 'admin:not_found';
  end if;
  if p.deleted_at is not null then
    return jsonb_build_object('ok', false, 'error', 'already_deleted');
  end if;
  v_was_public := coalesce((publication_eligibility(p_paper)->>'record_public')::boolean, false);
  update papers set
    deleted_at = now(), deleted_by = p_actor, deletion_reason = p_reason,
    deleted_token_hash = confirmation_token_hash, confirmation_token_hash = null
  where id = p_paper;
  perform admin_log(p_paper, p_actor, 'administrator', 'paper_deleted',
    jsonb_build_object('reason', p_reason, 'purge_after', v_after, 'was_public', v_was_public,
                       'file_sha256', p.file_sha256));
  return jsonb_build_object('ok', true, 'deleted_at', now(), 'purge_after', v_after);
end;
$fn$;

create or replace function admin_restore_paper(p_actor uuid, p_paper uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $fn$
declare
  p papers%rowtype;
begin
  perform admin_require_role(p_actor, array['administrator']);
  select * into p from papers where id = p_paper for update;
  if not found then
    raise exception 'admin:not_found';
  end if;
  if p.deleted_at is null then
    return jsonb_build_object('ok', false, 'error', 'not_deleted');
  end if;
  if p.purge_started_at is not null then
    return jsonb_build_object('ok', false, 'error', 'purge_in_progress');
  end if;
  update papers set
    confirmation_token_hash = coalesce(confirmation_token_hash, deleted_token_hash),
    deleted_token_hash = null, deleted_at = null, deleted_by = null, deletion_reason = null
  where id = p_paper;
  perform admin_log(p_paper, p_actor, 'administrator', 'paper_restored',
    jsonb_build_object('deleted_at', p.deleted_at, 'reason', p.deletion_reason));
  return jsonb_build_object('ok', true);
end;
$fn$;

-- Recently deleted, for administrators only.
create or replace function admin_deleted_list(p_actor uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $fn$
begin
  perform admin_require_role(p_actor, array['administrator']);
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'paper_id', p.id, 'title', p.title, 'title_ar', p.title_ar, 'year', p.year,
      'deleted_at', p.deleted_at, 'deleted_by_email', u.email, 'reason', p.deletion_reason,
      'purge_after', p.deleted_at + paper_deletion_retention(),
      'purge_started', p.purge_started_at is not null) order by p.deleted_at desc, p.id)
    from papers p left join auth.users u on u.id = p.deleted_by
    where p.deleted_at is not null), '[]'::jsonb);
end;
$fn$;

-- Deleted papers whose window has passed, oldest first (bounded).
create or replace function admin_purge_due(p_actor uuid, p_limit int default 3)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $fn$
begin
  perform admin_require_role(p_actor, array['administrator']);
  return coalesce((
    select jsonb_agg(id order by deleted_at, id) from (
      select id, deleted_at from papers
      where deleted_at is not null and deleted_at + paper_deletion_retention() <= now()
      order by deleted_at, id
      limit least(greatest(coalesce(p_limit, 3), 1), 20)) d), '[]'::jsonb);
end;
$fn$;

-- Stage 2a: start permanent removal. From here the paper cannot be
-- restored. Returns the private storage paths for the server to remove
-- BEFORE the rows are deleted, so a failure leaves a retryable record,
-- never an unrecorded file. Repeatable.
create or replace function admin_purge_prepare(p_actor uuid, p_paper uuid, p_immediate boolean)
returns jsonb
language plpgsql
security definer
set search_path = public
as $fn$
declare
  p papers%rowtype;
  v_paths text[];
begin
  perform admin_require_role(p_actor, array['administrator']);
  select * into p from papers where id = p_paper for update;
  if not found then
    raise exception 'admin:not_found';
  end if;
  if p.deleted_at is null then
    return jsonb_build_object('ok', false, 'error', 'not_deleted');
  end if;
  if p.purge_started_at is null and not coalesce(p_immediate, false)
     and p.deleted_at + paper_deletion_retention() > now() then
    return jsonb_build_object('ok', false, 'error', 'retention_not_over');
  end if;
  -- An extraction claimed just before the deletion may still be writing.
  if p.extraction_status = 'processing' and p.extraction_started_at > now() - interval '10 minutes' then
    return jsonb_build_object('ok', false, 'error', 'extraction_running');
  end if;
  if p.purge_started_at is null then
    update papers set purge_started_at = now() where id = p_paper;
    perform admin_log(p_paper, p_actor, 'administrator', 'paper_purge_started',
      jsonb_build_object('immediate', coalesce(p_immediate, false)));
  end if;
  select coalesce(array_agg(distinct x order by x), '{}') into v_paths from (
    select p.file_path as x
    union all select storage_path from document_versions where paper_id = p_paper
    union all select object_path from submission_acceptances where paper_id = p_paper) f
  where x is not null;
  return jsonb_build_object('ok', true, 'paths', to_jsonb(v_paths));
end;
$fn$;

-- Stage 2b: remove every row that belongs to the paper, after its files
-- were removed. A table this misses keeps its foreign key to papers, so
-- the final delete fails and nothing is removed: never a silent orphan.
create or replace function admin_purge_paper(p_actor uuid, p_paper uuid, p_objects_removed int)
returns jsonb
language plpgsql
security definer
set search_path = public
as $fn$
declare
  p papers%rowtype;
  acc submission_acceptances%rowtype;
  v_researchers uuid[];
  v_counts jsonb;
  v_removed_researchers int;
begin
  perform admin_require_role(p_actor, array['administrator']);
  select * into p from papers where id = p_paper for update;
  if not found then
    raise exception 'admin:not_found';
  end if;
  if p.deleted_at is null or p.purge_started_at is null then
    return jsonb_build_object('ok', false, 'error', 'not_prepared');
  end if;
  select * into acc from submission_acceptances
  where id = p.submission_acceptance_id or paper_id = p_paper
  order by (id = p.submission_acceptance_id) desc limit 1;

  v_counts := jsonb_build_object(
    'extraction_runs', (select count(*) from ai_generations where paper_id = p_paper),
    'notes', (select count(*) from review_notes where paper_id = p_paper),
    'issues', (select count(*) from review_issues where paper_id = p_paper),
    'approvals', (select count(*) from review_approvals where paper_id = p_paper),
    'document_versions', (select count(*) from document_versions where paper_id = p_paper),
    'article_versions', (select count(*) from article_versions v join articles a on a.id = v.article_id where a.paper_id = p_paper),
    'reader_permissions', (select count(*) from knowledge_permissions where paper_id = p_paper),
    'authors', (select count(*) from paper_researchers where paper_id = p_paper));
  select coalesce(array_agg(researcher_id), '{}') || p.submitted_by into v_researchers
  from paper_researchers where paper_id = p_paper;

  perform set_config('sarp.purging_paper', p_paper::text, true);

  update papers set last_applied_generation_id = null, submission_acceptance_id = null where id = p_paper;
  delete from ai_generations where paper_id = p_paper;
  update articles set current_version_id = null, published_version_id = null where paper_id = p_paper;
  delete from article_versions where article_id in (select id from articles where paper_id = p_paper);
  delete from articles where paper_id = p_paper;
  delete from knowledge_permissions where paper_id = p_paper;
  delete from review_issues where paper_id = p_paper;
  delete from review_notes where paper_id = p_paper;
  delete from review_approvals where paper_id = p_paper;
  delete from document_versions where paper_id = p_paper;
  delete from public_records where paper_id = p_paper;
  delete from activity_counts where paper_id = p_paper;
  delete from review_assignments where paper_id = p_paper;
  delete from paper_reviews where paper_id = p_paper;
  delete from paper_researchers where paper_id = p_paper;
  delete from submission_acceptances where paper_id = p_paper or id = acc.id;
  delete from papers where id = p_paper;
  -- Only people this paper alone brought in: anyone linked to, or the
  -- submitter of, any other paper stays exactly as they are.
  delete from researchers r
  where r.id = any(v_researchers)
    and not exists (select 1 from paper_researchers x where x.researcher_id = r.id)
    and not exists (select 1 from papers x where x.submitted_by = r.id);
  get diagnostics v_removed_researchers = row_count;

  perform set_config('sarp.purging_paper', '', true);

  perform admin_log(p_paper, p_actor, 'administrator', 'paper_purged', jsonb_build_object(
    'reason', p.deletion_reason, 'deleted_at', p.deleted_at, 'deleted_by', p.deleted_by,
    'purge_started_at', p.purge_started_at,
    'file_sha256', p.file_sha256, 'file_size', p.file_size,
    'objects_removed', p_objects_removed, 'researchers_removed', v_removed_researchers,
    'removed', v_counts,
    'acceptance', case when acc.id is not null then jsonb_build_object(
      'agreement_version_id', acc.agreement_version_id, 'agreement_sha256', acc.agreement_sha256,
      'accepted_at', acc.accepted_at, 'claimed_role', acc.claimed_role,
      'publication_setting', acc.publication_setting, 'processing_decision', acc.processing_decision) end));
  return jsonb_build_object('ok', true);
end;
$fn$;

-- ------------------------------------------------------------
-- Grants: the server (service_role) only; nothing for browser roles.
-- ------------------------------------------------------------
do $grants$
declare
  r record;
  v_api text[] := array['admin_deletion_preview', 'admin_delete_paper', 'admin_restore_paper', 'admin_deleted_list',
                        'admin_purge_due', 'admin_purge_prepare', 'admin_purge_paper'];
  v_all text[] := v_api || array['paper_deletion_retention', 'refuse_change_unless_purging'];
begin
  for r in
    select p.oid::regprocedure as sig, p.proname
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = any(v_all)
  loop
    execute format('revoke all on function %s from public, anon, authenticated, service_role', r.sig);
    if r.proname = any(v_api) then
      execute format('grant execute on function %s to service_role', r.sig);
    end if;
  end loop;
end $grants$;

-- A trigger function; no browser role needs to call it (advisor, 2026-12-12).
revoke execute on function stamp_submission_extraction_policy() from anon, authenticated;

commit;

-- ------------------------------------------------------------
-- Rollback (safe only while no paper has deletion state; a deleted paper
-- would reappear everywhere, and its private link would stay broken):
--   begin;
--   -- first restore every deleted paper with admin_restore_paper, then:
--   drop function if exists admin_deletion_preview(uuid, uuid), admin_delete_paper(uuid, uuid, text),
--     admin_restore_paper(uuid, uuid), admin_deleted_list(uuid), admin_purge_due(uuid, int),
--     admin_purge_prepare(uuid, uuid, boolean), admin_purge_paper(uuid, uuid, int);
--   -- re-create the four replaced functions from 0015 and the three
--   -- triggers with refuse_change(); then drop the five papers columns.
--   commit;
-- The dropped audit foreign key is not restored once any paper has been
-- permanently removed: its audit events intentionally name a paper that no
-- longer exists.
-- ------------------------------------------------------------
