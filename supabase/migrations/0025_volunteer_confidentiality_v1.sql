-- Migration 0025: the volunteer confidentiality commitment, Version 1, the
-- wording the founder approved on 31 December 2026
-- (docs/legal/volunteer-confidentiality.v1.en.md and .ar.md).
--
-- Adds that one version row, INACTIVE. Draft 1 (migration 0015) stays as it
-- was: a changed wording is always a new row, never an edit. Nothing is
-- switched on, so no volunteer can open a submission because of this file.
-- Switching it on is a separate, deliberate step (docs/admin-review.md, §2,
-- step 6), and only after the application that carries these files is live.
--
-- Requires 0015. Idempotent. No existing row is changed and no permission is
-- widened.

insert into confidentiality_versions (id, version_label, version_date, sha256_en, sha256_ar, active)
values ('volunteer-confidentiality-2026-12-31', '1', '2026-12-31',
        'e893f4fbca660778f332e64cf4d432edd4625e8c317c63ef5cf58a74a7f6d602', 'bd523b5721b9c7f4b251f7b41a315c4d479816f9698dd2f008494c411ca4c093', false)
on conflict (id) do nothing;
