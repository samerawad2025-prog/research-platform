-- 0027_larger_files.sql
--
-- Raises the largest research file from 20 MB to 50 MB, so that scanned
-- theses can be submitted. 50 MB is the most the Supabase free plan stores
-- in one object and the most Gemini reads in one PDF.
--
-- Apply BEFORE deploying the code that accepts 50 MB. The old code keeps
-- enforcing 20 MB, so applying early changes nothing for researchers.
-- Requires 0012 and 0015. Idempotent. No row is changed or deleted.
--
-- Rollback (only while no stored file is larger than 20 MB): put the three
-- 20971520 values back and re-run admin_prepare_document from 0015.

begin;

update storage.buckets set file_size_limit = 52428800 where id = 'papers';

alter table submission_acceptances drop constraint if exists submission_acceptances_declared_size_check;
alter table submission_acceptances add constraint submission_acceptances_declared_size_check
  check (declared_size > 0 and declared_size <= 52428800);

alter table document_versions drop constraint if exists document_versions_declared_size_check;
alter table document_versions add constraint document_versions_declared_size_check
  check (declared_size is null or (declared_size > 0 and declared_size <= 52428800));

-- Unchanged from 0015 except the redacted-copy size limit. CREATE OR REPLACE
-- with the same signature keeps the existing grants.
create or replace function admin_prepare_document(
  p_actor uuid, p_paper uuid, p_origin text, p_extension text, p_declared_size bigint, p_note text, p_redaction_note text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $fn$
declare
  o document_versions%rowtype;
  v_id uuid := gen_random_uuid();
  v_path text;
  v_red text := nullif(btrim(coalesce(p_redaction_note, '')), '');
begin
  perform admin_require_access(p_actor, p_paper);
  if p_origin not in ('original_reviewed', 'redacted_copy') or p_extension not in ('pdf', 'docx') then
    raise exception 'admin:invalid_input';
  end if;
  select * into o from document_versions where paper_id = p_paper and kind = 'original' order by created_at limit 1;
  if not found then
    raise exception 'admin:original_not_registered';
  end if;
  if p_origin = 'original_reviewed' and p_extension <> o.file_extension then
    raise exception 'admin:invalid_input';
  end if;
  if p_origin = 'redacted_copy' and (v_red is null or coalesce(p_declared_size, 0) <= 0 or p_declared_size > 52428800) then
    raise exception 'admin:invalid_input';
  end if;
  v_path := 'dissemination/' || p_paper::text || '/' || v_id::text || '.' || p_extension;
  insert into document_versions (id, paper_id, kind, origin, storage_path, file_extension, declared_size, derived_from,
                                 provenance_note, redaction_note, state, created_by)
  values (v_id, p_paper, 'dissemination', p_origin, v_path, p_extension,
          case p_origin when 'original_reviewed' then o.size_bytes else p_declared_size end, o.id,
          coalesce(nullif(btrim(coalesce(p_note, '')), ''), case p_origin when 'original_reviewed' then 'the original, reviewed and designated without change' end),
          v_red, 'pending_upload', p_actor);
  perform admin_log(p_paper, p_actor, admin_actor_role(p_actor), 'document_version_created',
                    jsonb_build_object('version_id', v_id, 'origin', p_origin, 'derived_from', o.id));
  return jsonb_build_object('ok', true, 'id', v_id, 'storage_path', v_path,
                            'original_storage_path', o.storage_path, 'original_sha256', o.sha256, 'declared_size', case p_origin when 'original_reviewed' then o.size_bytes else p_declared_size end);
end;
$fn$;

commit;
