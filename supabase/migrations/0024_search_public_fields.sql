-- Migration 0024: library search also finds a study by its university,
-- school or department, supervisor, degree and year.
--
-- Before this, public_catalogue matched only titles, abstracts and author
-- names, so "University of Khartoum" or a supervisor's name found nothing.
-- The searched text is now built from public_record_fields, the same
-- allowlist the public study page shows. Nothing else changes: same
-- arguments, same result shape, same eligibility check, same grants
-- (create or replace keeps them).
--
-- Requires 0016. Idempotent. No row is changed.
-- Rollback: run the public_catalogue function from 0016 again.

begin;

create or replace function public_catalogue(p jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, extensions
as $fn$
declare
  v_q text := public_fold(left(coalesce(p->>'q', ''), 200));
  v_unit uuid;
  v_year int;
  v_degree text := nullif(btrim(left(coalesce(p->>'degree', ''), 100)), '');
  v_type text := nullif(p->>'type', '');
  v_limit int := least(greatest(coalesce((p->>'limit')::int, 20), 1), 50);
  v_page int := greatest(coalesce((p->>'page')::int, 1), 1);
  v_terms text[];
  v_out jsonb;
begin
  begin
    v_unit := nullif(p->>'unit', '')::uuid;
    v_year := nullif(p->>'year', '')::int;
  exception when others then
    return jsonb_build_object('ok', false, 'error', 'invalid_filter');
  end;
  if v_type is not null and v_type not in ('thesis', 'article') then
    return jsonb_build_object('ok', false, 'error', 'invalid_filter');
  end if;
  v_terms := case when v_q is null then '{}'::text[] else (select array_agg(t) from unnest(string_to_array(v_q, ' ')) t where t <> '') end;
  if cardinality(v_terms) > 8 then v_terms := v_terms[1:8]; end if;

  with pub as (
    select pr.public_id, p.id, e
    from public_records pr
    join papers p on p.id = pr.paper_id
    cross join lateral (select publication_eligibility(p.id) as e) el
    where coalesce((e->>'record_public')::boolean, false)
  ), rows as (
    select pub.public_id, pub.e, p.id, p.year, nullif(btrim(p.degree_type), '') as degree,
           case when p.document_type in ('thesis', 'article') then p.document_type end as dtype,
           r.academic_unit_id as unit_id,
           -- Only what the public record itself shows (public_record_fields),
           -- so search can never reveal a private value by matching it.
           case when v_q is not null then (
             select public_fold(concat_ws(' ', f->>'title', f->>'title_ar', f->>'abstract', f->>'abstract_ar',
               (select string_agg(x->>'name', ' ') from jsonb_array_elements(f->'authors') x),
               f->>'supervisor_name', f->>'degree_type', f->>'year',
               f#>>'{institution,name_en}', f#>>'{institution,name_ar}',
               f#>>'{unit,name_en}', f#>>'{unit,name_ar}', f#>>'{unit,text}'))
             from public_record_fields(p.id, pub.public_id, pub.e) f) end as hay,
           coalesce(nullif(btrim(p.title), ''), p.title_ar) as sort_title
    from pub join papers p on p.id = pub.id join paper_reviews r on r.paper_id = p.id
  ), matched as (
    -- Every word of the query must appear (after folding).
    select * from rows where coalesce((select bool_and(position(t in hay) > 0) from unnest(v_terms) t), true)
  ), filtered as (
    select * from matched
    where (v_unit is null or unit_id = v_unit) and (v_year is null or year = v_year)
      and (v_degree is null or degree = v_degree) and (v_type is null or dtype = v_type)
  )
  select jsonb_build_object(
    'ok', true,
    'total', (select count(*) from filtered),
    'page', v_page, 'limit', v_limit,
    'items', coalesce((
      select jsonb_agg(public_record_fields(f.id, f.public_id, f.e) - 'abstract' - 'abstract_ar' - 'supervisor_name'
               || jsonb_build_object('snippet', left(coalesce(nullif(btrim(pp.abstract), ''), nullif(btrim(pp.abstract_ar), ''), ''), 280),
                                     'snippet_lang', case when nullif(btrim(pp.abstract), '') is not null then 'en' when nullif(btrim(pp.abstract_ar), '') is not null then 'ar' end)
               order by f.year desc nulls last, f.sort_title, f.public_id)
      from (select * from filtered order by year desc nulls last, sort_title, public_id
            limit v_limit offset (v_page - 1) * v_limit) f
      join papers pp on pp.id = f.id), '[]'::jsonb),
    -- Each facet counts the records matching the query and every OTHER
    -- filter, so a choice never leads to an empty page. Only values that
    -- public records actually have are listed.
    'facets', jsonb_build_object(
      'unit', coalesce((select jsonb_agg(jsonb_build_object('id', u.id, 'name_en', u.name_en, 'name_ar', u.name_ar, 'count', c.n) order by coalesce(u.name_en, u.name_ar))
                        from (select unit_id, count(*) n from matched
                              where unit_id is not null and (v_year is null or year = v_year) and (v_degree is null or degree = v_degree) and (v_type is null or dtype = v_type)
                              group by unit_id) c join academic_units u on u.id = c.unit_id), '[]'::jsonb),
      'year', coalesce((select jsonb_agg(jsonb_build_object('value', year, 'count', n) order by year desc)
                        from (select year, count(*) n from matched
                              where year is not null and (v_unit is null or unit_id = v_unit) and (v_degree is null or degree = v_degree) and (v_type is null or dtype = v_type)
                              group by year) c), '[]'::jsonb),
      'degree', coalesce((select jsonb_agg(jsonb_build_object('value', degree, 'count', n) order by degree)
                          from (select degree, count(*) n from matched
                                where degree is not null and (v_unit is null or unit_id = v_unit) and (v_year is null or year = v_year) and (v_type is null or dtype = v_type)
                                group by degree) c), '[]'::jsonb),
      'type', coalesce((select jsonb_agg(jsonb_build_object('value', dtype, 'count', n) order by dtype)
                        from (select dtype, count(*) n from matched
                              where dtype is not null and (v_unit is null or unit_id = v_unit) and (v_year is null or year = v_year) and (v_degree is null or degree = v_degree)
                              group by dtype) c), '[]'::jsonb)))
  into v_out;
  return v_out;
end;
$fn$;

commit;
