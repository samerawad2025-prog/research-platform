# Phase 3 release runbook

## Volunteer confidentiality Version 1: 31 December 2026

The founder approved the new wording on 31 December 2026. It is not switched on. Order: merge and deploy; apply `supabase/migrations/0025_volunteer_confidentiality_v1.sql` (one inactive row, so either order is safe); then, only on the founder's separate yes, switch it on with the statement in Stage F, step 5.

## Version 5 combined consent: 18 November 2026

The founder requested one checkbox for submission and reader/article consent. [Version 5 release notes](legal/submission-v5-release.md) describe the prospective change. It supersedes the earlier two-checkbox presentation for new V5 submissions only.

Release order: apply migration 0022 with V5 inactive; deploy the compatible application after hosted checks pass; verify the exact production commit; then activate V5 EN/AR with the guarded script in supabase/release/activate-v5.sql. Existing acceptances and permissions are not updated. The prior V4 flow remains usable until activation. No extraction configuration changes are needed.

Validation includes exact legal hashes, real Postgres fresh/upgrade tests, rollback of paper creation on permission failure, retry after withdrawal, and bilingual browser checks. The separate hosted test database was unavailable; isolated GitHub-hosted Postgres supplies the database test environment. Record deployment and activation evidence in PR #52.


## Phase 4 package released: 24 October 2026

Released through PR #29, merge `1993837a`, on 24 October. Production deployment `dpl_EroQbwrUBFxuUJS2heeCLY69W5gE` is READY with the live alias. The live catalogue, research page and signed-in administrator queue/review were checked in the browser. The existing real paper remains public and its reader is correctly absent without optional permission.

Migration 0021 was applied on 22 October and rechecked on 24 October: 41 papers, no optional grants and no articles. Production-only RESEARCH_KNOWLEDGE is enabled. Existing full-document Gemini extraction and submission agreement v4 are unchanged. English/Arabic browser workflows, all regressions, and real Postgres fresh/upgrade tests passed before merge. Live reader/article provider responses are not yet verified; synthetic tests used simulated outputs. No permission was created on a user's behalf. See [reader and articles](research-knowledge.md).


## Current launch status: 2026-10-18 (Khartoum)

This dated update supersedes earlier statements that the catalogue is off, the origin is unset, or the full-text restriction must remain active.

Phase 3 M0-M6 and the public launch are complete. Production serves the accepted submission flow, automatic free-tier Gemini with manual fallback, founder review, catalogue/search, citations and activity metrics. One genuine record is approved; development/test records remain private.

On 2026-10-17 the founder explicitly authorized public full text and indexing. `PUBLIC_SITE_ORIGIN=https://research-platform-5zpu.vercel.app` is Production-only. Deployment `dpl_DpFPDNPrXvVkoYwkwPo1zzYiEacx` (application tree at `8a1967d7`, fra1) was READY with the production alias. Live record metadata showed `index, follow` and the correct canonical URL; PDF reading and download links appeared. On 2026-10-18 robots.txt and sitemap.xml both returned HTTP 200, with private routes disallowed and the public sitemap advertised.

The founder lifted `fulltext_legal_advice` through an audited configuration change, superseding the earlier hold. **No claim is made that legal advice was obtained or that enforceability was certified.** Full text still requires the recorded permission, an eligible approved record, and an approved dissemination copy; embargo and withdrawal checks remain. The papers bucket stays private.

The founder subsequently restored publication approval on 2026-10-18 after an admin action had marked the record reviewed/private. Read-only checks then confirmed one public record, with record, abstract and full text eligible. No acceptance was rewritten; no test record was published.

Next: [Phase 4 plan](../PHASE_4_PLAN.md), starting with launch usability and operational reliability, then a bounded research-directions pilot. Work remains cloud-only. No new provider, paid service, institution rollout, volunteer access or outbound campaign is authorized by this status update.


**This is the one authoritative release procedure for Phase 3 (M1–M6).** Where `docs/deployment.md`, `docs/submission-flow.md` ("Cutover"), `docs/admin-review.md` (§2, §9), `docs/public-research.md` (§8), `docs/legal/README.md` or `supabase/migrations/README.md` describe release steps, they explain *why*; this file says *what, in which order*. If they disagree, this file wins and the other one should be corrected.

Prepared 2026-09-30 against candidate commit `f433a37` (PR #22 head) plus the release-prep PR. Production observations below were read-only.

---

## Current rollout: 2026-10-15 (Khartoum)

This dated state supersedes pending instructions in older sections. The founder approved the first administrator and private admin activation. The confirmed Auth account was bootstrapped using the owner-only function; one active administrator exists. Stage F founder access is complete; volunteer onboarding remains deferred. The founder reported disabling public sign-ups and set the password privately. Auth dashboard configuration was not independently readable through the connector.

Production `ADMIN_REVIEW=enabled` was deployed as `dpl_CgnfFgZNZ2hd7nzBuZHionJizAep` (application commit `15f94476`, `fra1`, READY). The live `/admin` page displays staff sign-in; the founder confirmed successful password sign-in and a working review queue. Four known synthetic release papers were withdrawn through the audited decision function, with their records and history preserved.

Stages A, A2, B+D and E are complete. Version 4 EN/AR is active, extraction is automatic under the free tier, and manual entry remains available. There are 40 papers and 4 acceptances. Public publication remains disabled. Volunteer confidentiality activation (D3) and public-launch activation remain separate items; D3 does not block the founder administrator. The later dated decisions below settle D4 and the initial-address part of D6.

No Preview Gemini key exists. The six historical cleanup targets were absent from the recent deployment listing during takeover. The isolated test database is inactive. No real Gemini call was made for this administrator rollout.

### Launch-preparation decisions, later on 2026-10-15

- D4 is ready: the founder has a private manual request log with instructions and a separate launch-decisions tab. No request or private document is stored in this public repository.
- D6 initial-address decision is approved: use the existing free Vercel address initially, leave `PUBLIC_SITE_ORIGIN` unset, and defer the permanent domain. Catalogue indexing and sitemap publication remain off.
- The founder identified repeated UofK uploads as tests and asked to retain the most complete copy. Four confirmed copies tied for completeness; the newest was retained privately. The other 11 were withdrawn through the audited admin function. Paper contents, files and AI history were preserved. Together with the four earlier synthetic release records, 15 reviews are withdrawn.
- There are no publication approvals or public records. The retained reference sample is not launch content. Genuine eligible UofK submissions, permission review and a separate founder publication decision remain before Stage G activation.
- Use [launch-checklist.md](launch-checklist.md) for the founder's operating steps. No feature flag, origin, key, agreement or database schema was changed for this preparation.

## 0. Historical release preparation (2026-10-04)

### Founder decisions of 2026-10-04 (supersede the manual-only launch plan)
1. **Gemini reading is the default** submission experience, with a clear secondary **"Enter details manually"** choice before anything is sent, and manual entry also offered when reading fails (no new upload). A manual choice prevents every Gemini call for that submission.
2. **The Gemini API project is confirmed free tier (unpaid).** Billing is not enabled, and paid Gemini is **not** the launch arrangement. Under Google's unpaid terms, submitted content and responses are used to improve Google's products and machine-learning technologies, human reviewers may read them, and Google asks that no sensitive, confidential or personal information be submitted.
3. **The agreement matches actual processing:** agreement **version 4** (`docs/legal/submission-terms.v4.*.md`, `gemini_api_unpaid`, migration **0020**) says that the first pages of the document (or Word text) are sent to Google, names included and nothing removed; that Google may use inputs and outputs to improve its products and machine-learning technologies; that human reviewers may process them; and that manual entry sends nothing. No anonymization, no-training or unsupported deletion promise; acceptance is not presented as overriding Google's restrictions. Version 2 (paid) and version 3 (excerpt-only, withdrawn) are never to be activated. Acceptance of the applicable version and the researcher's choice are enforced on the server before any Gemini call; nothing broader applies to existing papers.
4. **Full-document extraction restored (founder decision, later on 2026-10-04):** the excerpt-only pipeline was removed; Gemini reads the document as before (first 10 pages, up to 25 on a second pass; Word text), including authors, supervisor and scanned PDFs, with the working Production model.
5. **The premature thank-you screen is fixed** (the legacy form showed "Thank you…" while the next page loaded).

Built on the release-prep branch, with migrations **0018**, **0019** and **0020** as **Stage A2**. (0019 seeds the withdrawn version 3 and is already applied to the test project, so it is kept unchanged; 0020 adds version 4.)

### Built and tested locally
Everything in PRs #16–#22 (M0 docs, M1 manual path, M2A acceptance, M2B/M3 new form + LinkedIn, M4 review, M5 public site, M6 citations/metrics). Local Postgres 16 and a local Supabase stack with real GoTrue; CI (`test`) green on every head.

Release-level local proof (this PR): `scripts/rehearse-release.sh` starts from **production's own `schema.sql`** (`origin/research-platform`), applies 0011, 0012, 0013, 0015, 0016, 0017 (each twice, proving idempotency), confirms the legacy anonymous path still works, applies 0014, confirms it is closed, and compares the result with a fresh install (release `schema.sql` + 0014). Result: **identical structure and privileges.**

### Verified on a hosted isolated environment
Test project `qwxfxckrabvuvuzidxuo` (`research-platform-test`, free plan, eu-central-1, Postgres 17.11), created 2026-09-30. Results in §7:
- **Stage A rehearsed on hosted Postgres:** production's `schema.sql` (`f45dc690`), then 0011, 0012, 0013, 0015, 0016, 0017 fetched at `b4397b93` (md5 matched the repository) all applied cleanly; stage A's verification queries pass.
- **Legacy path before and after 0014, through the real Supabase gateway and Storage:** open before, refused after (H5, database half).
- **Storage CORS preflight** observed (H3, partly).
- **2026-10-02: H1–H11 complete.** Run against preview `dpl_AsGpKUfwJ4u7Y77DNHzfgoKJB2Bx` (`daed2b35`) after `check-isolation.js --live` passed; H11 re-run on `fra1` preview `dpl_68qKpVFHM4nKKdAW22QtCuj3YTd1` (`70d88ef3`) after the cross-region finding (30/30 events counted, 0 timeouts); H2's post-expiry upload refused by hosted Storage. All pass. Details in §7. Scripts: `scripts/hosted-verify-{submission,admin,public}.js`.

### Deployment snapshot from the original release (historical)
- **Released 2026-10-05 05:44 UTC:** Vercel production serves **`15f94476`** (merge of the reviewed stack #16–#23, one production deploy), deployment **`dpl_HLAiNGzahHCpqG11DmhQN2LSYmP6`**, region **`fra1`**, on `research-platform-5zpu.vercel.app` (no custom domain). Previous production: `dpl_AbLbM1G3PTBSWt6MSBbn4vTEUa3E` (`f45dc690`, `iad1`) — a valid rollback target **only while 0014 is not applied** (see §4 stage E). Vercel SSO on previews.
- Supabase `mzpkiuovjppmavqkppem` (the only project): **Stage A complete 2026-10-04** — 0011, 0012, 0013, 0015, 0016, 0017 applied (0014 **not** applied); **Stage A2 complete 2026-10-04 (23:50–23:51 UTC)**: 0018, 0019, 0020 applied and recorded, every agreement version (1–4) **inactive**, `extraction_policy` manual. 28 public tables. Legacy anonymous upload + `submit_paper` still **open** (by design until stage E). 36 papers, 0 Auth users. Details in §7.
- Production variables added 2026-10-05 05:40 UTC (Production only): `EXTRACTION_MODE=automatic`, `GEMINI_DATA_TERMS=unpaid`, `SUBMISSION_ACCEPTANCE_FLOW=enabled`, `SUBMISSION_TOKEN_SECRET` (Sensitive, 48 random bytes). `AI_PROVIDER`, `GEMINI_API_KEY`, `GEMINI_MODEL` unchanged; `ADMIN_REVIEW`, `PUBLIC_RESEARCH`, `PUBLIC_SITE_ORIGIN` unset. Database: Version 4 (EN + AR) **active** and `extraction_policy` **automatic** since 2026-10-05 05:40:50 UTC (versions 1–3 inactive).
- Re-checked read-only on 2026-10-02 15:36–16:10 UTC: Stage A PREFLIGHT (`supabase/release/stage-a-checks.sql`) **PASS**; data fingerprint `ece227369f14ec7f3639362b4c011dbf`; last paper created and last confirmation 2026-09-25.

### Blocked or unverified
| Item | Blocked on |
|---|---|
| Stage A2 (0018 + 0019 + 0020 on production) | **Done 2026-10-04**, independently re-verified read-only 2026-10-05 (§7) |
| Gemini reading under the new code (§4, release session) | **Done 2026-10-05** (founder approved Version 4; release verified in production, §7) |
| 0014 cutover | **Done 2026-10-07** (§7) |
| Volunteers opening submissions | Founder approval of the confidentiality draft |
| Public site | First admin, reviewed/approved UofK records, domain decision |
| Full text | Sudan-qualified legal advice + dissemination copies (`docs/legal/README.md`); stays off |
| §8 request handling | Founder's private request log (process, not code) |

---

## 1. Known hazard: previews share the production database

`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are set for Development, Preview **and** Production. Every Vercel preview (including each PR in the stack) therefore talks to the **production** database and bucket with the anon key. `SUPABASE_SERVICE_ROLE_KEY` and `GEMINI_API_KEY` are Production-only, so preview server routes cannot use the service role — but a preview serving the legacy form can still upload files and call `submit_paper` against production. Only Vercel SSO keeps outsiders off previews.

**Rule:** do not submit anything through a preview until §2's branch-scoped variables are in place and `scripts/check-isolation.js` passes for it.

---

## 2. Isolated hosted test environment

**State (2026-09-30):** steps 1–4 are done except the service key; step 5 is not. Blockers: (a) the Supabase connector available to Claude returns only publishable keys, so `SUPABASE_SERVICE_ROLE_KEY` for the test project must be copied by Samer (Dashboard → test project → Settings → API Keys → `service_role`/secret) into Vercel as a **Preview, branch `claude/phase3-release-prep`, Sensitive** variable; (b) Claude's container cannot reach `*.supabase.co` or `*.vercel.app` directly (network policy), so `--live` isolation and HTTP checks run from a machine that can, or through the connectors.

Setup (as performed; free tier allows two active projects, the organization is on the free plan with one other) (free tier allows two projects; **no cost** if it stays on the free plan — Supabase branching would need a paid plan):

1. Supabase → New project `research-platform-test` (free, any region). Record its ref.
2. SQL editor on **the test project**: run `supabase/schema.sql` from the candidate commit, then `0014_close_legacy_submission_path.sql` (the post-cutover shape). For the cutover checks (H5) use a second run: `git show origin/research-platform:supabase/schema.sql`, then 0011→0013, 0015→0017, then 0014 (same order as §4).
3. Storage: create a private bucket `papers` (same settings as production).
4. Vercel → Project → Settings → Environment Variables, **Preview, branch `claude/phase3-release-prep` only**:
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (all from the test project), `AI_PROVIDER=mock`, `EXTRACTION_MODE=manual`, `SUBMISSION_TOKEN_SECRET=<random 32+ bytes>`, `SUBMISSION_ACCEPTANCE_FLOW=enabled`, `ADMIN_REVIEW=enabled`, `PUBLIC_RESEARCH=enabled`. **No** `GEMINI_API_KEY`. `PUBLIC_SITE_ORIGIN` unset (or the preview URL for the citation/sitemap checks).
   Branch-scoped values override the all-branches Preview values for that branch only.
5. Vercel → Deployment Protection → Protection Bypass for Automation: create a token (used as `x-vercel-protection-bypass` by the checks).
6. Redeploy the branch; note the deployment URL and commit.

The test project is now in the **post-cutover** shape (0014 applied). It also holds a test-only schema `release_test` (not in any migration; unreachable by browser roles) with `run_remote(sha, path)`, which fetches a repository file at an exact commit and executes it, and `call(...)`, which makes HTTP requests to the test project's own gateway. Synthetic rows: two `release-test/legacy-*` uploads/papers from H5.

**Isolation proof, before any write** (all must hold):
```sh
vercel env pull .env.isolation --environment=preview --git-branch=claude/phase3-release-prep
set -a; . ./.env.isolation; set +a
PRODUCTION_SUPABASE_REF=mzpkiuovjppmavqkppem node scripts/check-isolation.js --live
rm .env.isolation
```
It prints project refs only, fails with `NOT ISOLATED` if the URL or either key names production, keys name different projects, the service key is accepted by production, `AI_PROVIDER` is not mock, a Gemini key is present, or `EXTRACTION_MODE` is not manual. Then confirm the deployment's commit in Vercel equals the candidate SHA. Only synthetic records and test accounts (`@example.test`-style addresses) are used.

---

## 3. Migrations: what is applied, and never both ways

**`schema.sql` is for an empty database only.** It already contains 0011–0013 and 0015–0020; it deliberately does **not** contain 0014 (the cutover is applied last on production; a fresh install that should match post-cutover production runs `schema.sql` then 0014). **Never run `schema.sql` against production**, and never run migrations on a database built from the current `schema.sql` except 0014.

**The tracking table is not evidence.** `supabase_migrations.schema_migrations` lists only 0008–0010 because earlier files were run by hand. Identify state by fingerprint (read-only, safe on production):
```sql
select concat_ws(' ',
  case when exists(select 1 from information_schema.columns where table_name='papers' and column_name='manual_entry_at') then '0011' end,
  case when to_regclass('public.agreement_versions') is not null then '0012' end,
  case when exists(select 1 from information_schema.columns where table_name='researchers' and column_name='linkedin_public') then '0013' end,
  case when not exists(select 1 from pg_policies where schemaname='storage' and policyname='anon can upload research files') then '0014' end,
  case when to_regclass('public.staff_members') is not null then '0015' end,
  case when to_regclass('public.public_records') is not null then '0016' end,
  case when to_regclass('public.activity_counts') is not null then '0017' end,
  case when exists(select 1 from information_schema.columns where table_name='agreement_versions' and column_name='external_ai_processing') then '0018' end,
  case when exists(select 1 from pg_constraint where conname='agreement_versions_external_ai_processing_check' and pg_get_constraintdef(oid) like '%gemini_api_unpaid%') then '0019' end,
  case when exists(select 1 from agreement_versions where id='submission-terms-2026-10-04-v4-en') then '0020' end) as applied;
```
Production returned an empty string before Stage A, and `0011 0012 0013 0015 0016 0017` after it (2026-10-04). All of 0011–0017 are idempotent, so re-running one already applied is harmless; skipping one is not. Only 0014 checks its prerequisites explicitly; the others fail on their first reference to a missing object and roll back (each file is one `begin … commit` transaction). The Stage A checks below are the guard: each confirms the exact fingerprint before the next file is run.

**Dependencies:** 0012 ← 0011; 0013 ← 0012; 0015 ← 0012, 0013, Auth; 0016 ← 0015; 0017 ← 0016; 0018 ← 0011, 0012, 0013 and 0019 ← 0018 and 0020 ← 0019 (Stage A2, before the release session: the release code calls their functions); 0014 ← 0012, 0013 and a live new form. Numbers are not order: **0014 is last.**

Before running any migration on production, re-run `scripts/rehearse-release.sh` locally from the exact candidate commit; it must print `Release rehearsal passed`.

---

## 4. Production sequence

Stage 0 runs entirely on the isolated test environment; A–G are production. Each stage ends with a check; do not start the next until it passes. "Redeploy" means Vercel → Deployments → Redeploy the current production deployment, since environment variables take effect **only on the next build/deploy**, never on a running one.

### Stage 0 — hosted verification on the isolated environment (before any production change)
Nothing in stages A–G touches production until this passes.
1. `scripts/check-isolation.js --live` passes against the branch-scoped preview values (§2).
2. On the test project, rebuild the **production path**: production's `schema.sql` (`git show origin/research-platform:supabase/schema.sql`), then 0011, 0012, 0013, 0015, 0016, 0017 — the exact stage A order — and deploy the candidate with the stage B flags. This rehearses A and B on hosted infrastructure.
3. Run §6 H1–H11 against it, applying 0014 on the test project at the point H5 needs (after the new form works there, as in stage E).
4. Record every result in §7 with the commit, deployment id and test project ref.
Any failure: fix on the release branch, redeploy the preview, re-run the affected checks. Production stays untouched.

### Region (before stage B)
`vercel.json` on the release branch sets `"regions": ["fra1"]`. Deployments built from commits containing it run in Frankfurt, next to the database; the **current** production deployment is not affected. When the stack is merged (stage B), production functions move from `iad1` to `fra1` with that deploy — intended, and verified on the preview (§7, H11 re-run). Rollback: promoting the previous production deployment also restores its region.

### Stage A — production database, before any merge (exact procedure)

Precondition: stage 0 passed and recorded in §7 (met 2026-10-02).

**What it changes.** Six additive migrations: 22 new tables (6 → 28), new columns on `papers` (nullable) and `researchers` (`linkedin_public`, default false), new functions, and replacements of `get_paper_for_confirmation` / `confirm_researcher_metadata` with the **same signatures**. No existing row is updated or deleted; the old anonymous path stays open; nothing becomes visible to the public. The deployed app (`f45dc690`) keeps working and keeps its current behaviour, including automatic Gemini extraction for new papers, until stage B. Two small user-visible effects on the live confirmation page: a LinkedIn value that is not a LinkedIn profile address is refused with a clear message, and a Facebook value is ignored (production holds no LinkedIn or Facebook values today, and no researcher is shared between papers).

**Evidence it is safe (2026-10-02).**
- Same six files (SHA-256 below) applied on hosted Postgres 17 to a copy of the production schema (test project, §7) and then exercised end to end (H1–H11).
- `scripts/rehearse-stage-a.sh` (local Postgres 16 with Supabase's default grants): production schema `f45dc690` + synthetic data shaped like production (35 papers in the same status/failure/scope mix, 55 researchers, 50 author links, 70 AI rows) → every check below PASS; **data fingerprint identical before and after**; as the browser (`anon`): direct reads of `papers` return 0 rows, wrong token and bare paper UUID refused, correct token reads, the exact confirmation payload `f45dc690` sends succeeds (Facebook ignored, `٢٠١٩م` stored as 2019), legacy `submit_paper` succeeds and is stamped `manual`; anon has no access to new tables.
- `scripts/rehearse-release.sh`: migrated database identical in structure and privileges to a fresh install.
- Production PREFLIGHT read-only: **PASS** at 2026-10-02 ~16:10 UTC.

**Files (exactly these; unchanged since `b4397b93`):**

| Order | File | Lines | SHA-256 |
|---|---|---|---|
| 1 | `0011_manual_entry.sql` | 210 | `FAC1E84D07FA93D908DE430BC1B73E57A549DFDB2B28BD7CD3F905F0C19C72D2` |
| 2 | `0012_submission_acceptance.sql` | 546 | `47A085C339140610D797251F980DB63B4AAA76A3EC07A41ACBFDB00F0761196D` |
| 3 | `0013_linkedin_visibility_declared_authors.sql` | 397 | `1E5614CB72174CDEC8FB15B1134A54FECECC48392547069CD0860FEDFE14A724` |
| 4 | `0015_admin_review.sql` | 2366 | `485415578ADED442DBB29E29F02E621A311D0D28544EA27C2C1DED549E1C4241` |
| 5 | `0016_public_research.sql` | 391 | `CD7A6452FFCC035166C9ACEA8A43420C8B72365346A41EC1F3D06015E13BEBE6` |
| 6 | `0017_activity_metrics.sql` | 182 | `60DE5C1BEB67C77A8FAC0803E84C69D5F35A9AF2FF01B050B6EEB0F426BFBED8` |

Not 0014 (that is stage E). Never `schema.sql`.

**Procedure** (Supabase dashboard → the **production** project `mzpkiuovjppmavqkppem` → SQL Editor; check the project name in the top bar is *not* `research-platform-test`). Checks come from `supabase/release/stage-a-checks.sql`; paste one block at a time.
1. **Window.** A quiet time (production's last paper and confirmation: 2026-09-25). Allow 30 minutes.
2. **Copy of current data.** Database → Backups: note the newest backup time if one is listed. Whether or not one is, also export `papers`, `researchers`, `paper_researchers` and `ai_generations` as CSV from the Table Editor and keep them privately (they contain personal data).
3. **Preflight.** Run the `PREFLIGHT` block → must be `PASS`. Run the `DATA FINGERPRINT` block → write down `data_fingerprint`, `max_created`, `max_confirmed` (on 2026-10-02 it was `ece227369f14ec7f3639362b4c011dbf`).
4. **For each file in the order above:**
   a. Open it on GitHub at the PR #23 head (`supabase/migrations/<file>` → *Raw*), select all, copy, paste into a new SQL Editor query. The editor's last line number must equal the *Lines* column. (Optional, exact: download the raw file and compare `Get-FileHash <file> -Algorithm SHA256` with the table.)
   b. Run. Expected: success, no rows. The editor may warn about `drop … if exists` statements; they only replace the file's own triggers/constraints — confirm only if step a's line count matched.
   c. Run the matching `AFTER 00xx` block → must be `PASS`, and its `applied` column must show the files so far.
5. **After 0017:** run `DATA FINGERPRINT` again → identical to step 3 (if not, `max_created` / `max_confirmed` show whether a real submission or confirmation happened in between; otherwise STOP).
6. **Live app.** Open the production site's home and `/submit` pages; Vercel → Logs for the production deployment: no new errors in the next hour. No test submission is needed (the deployed app's calls were exercised against the migrated schema in the rehearsal).

**Stop conditions — do not continue, report instead:**
- any `STOP:` result (it names the reason), or a PREFLIGHT that is not `PASS`;
- a migration that ends with an error: because each file is a single transaction, nothing from it was applied; confirm by re-running the previous step's `AFTER` block (it must still `PASS`), then stop;
- a line count that does not match, or a query that runs for more than two minutes (cancel it; the transaction rolls back);
- the data fingerprint changed without a matching new submission or confirmation;
- new errors in the production logs after step 6.
Do **not** run any rollback block from the files, and do not re-run a file, without asking first. (Re-running is harmless — every file is idempotent — but a STOP means something is unexpected and should be looked at first.)

**Rollback.** Not expected to be needed: nothing in the deployed app depends on the new objects. Each file ends with a commented rollback block, to be used only in reverse order (0017 → 0011) and only after review.

**Done when:** `AFTER 0017` is `PASS`, the data fingerprint is unchanged, and the result is recorded in §7.

### Stage A2 — migrations 0018, 0019 and 0020 on production, before any merge (exact procedure)

Precondition: Stage A done (2026-10-04). **Needs its own founder approval.** Required before the release session: the release code calls 0018's `create_submission_intent` (17 arguments) and `external_ai_permission` (0019's version; its extra `known_names` output served the withdrawn excerpt and is ignored); without them the extraction route refuses everything (`503 database_not_ready`, nothing sent) and the new form reports submissions unavailable.

**What it changes.** Additive (`supabase/migrations/README.md`, 0018, 0019 and 0020; 0019 seeds version 3 inactive — withdrawn, never activated — and 0020 seeds version 4 inactive; on production both are plain inserts): one column on `agreement_versions`, two on `submission_acceptances`, agreement versions 2 (paid, superseded), 3 (excerpt, withdrawn) and 4 (free tier, full document) seeded **inactive**, the acceptance functions replaced, one new service-role function, the confirmation read gains `automatic_processing`, a paper inserted by the legacy anonymous path is stamped `manual`, and the arrangement constraints allow `gemini_api_unpaid`. **No existing row is changed** (the data fingerprint stays identical), nothing becomes active, `extraction_policy` is untouched, and the deployed app (`f45dc690`) keeps working unchanged (it ignores the stamp and the new key).

**Evidence it is safe (2026-10-04, local).** `scripts/rehearse-stage-a2.sh` (production schema `f45dc690` + synthetic production-shaped rows + Stage A, then 0018, 0019 and 0020, each twice): PREFLIGHT A2, AFTER 0018, AFTER 0019 and AFTER 0020 **PASS**, fingerprint identical, f45dc690's browser calls (confirmation read, confirm, legacy `submit_paper`) work, a legacy paper is stamped `manual` even under an automatic policy, no existing paper becomes readable. `scripts/rehearse-release.sh`: migrated (0011–0020, then 0014) = fresh install. Postgres suites (`supabase/tests/run-0012.sh`) and browser suites pass. Hosted: §7.

**Files:** `0018_ai_processing_agreement.sql`, `0019_gemini_free_tier_agreement.sql` and `0020_free_tier_full_document_agreement.sql`; SHA-256, line counts and the filled-in record statements: **`supabase/release/STAGE_A2_PACKAGE.md`**.

**Procedure** (SQL Editor on the **production** project `mzpkiuovjppmavqkppem`, one block per query, as in Stage A):
1. `PREFLIGHT A2` from `supabase/release/stage-a2-checks.sql` → `PASS`.
2. `DATA FINGERPRINT` from `supabase/release/stage-a-checks.sql` → write it down.
3. The raw 0018 file (line count must match). The editor warns about `drop … if exists`; confirm only if the count matched. Expected: success, no rows.
4. `AFTER 0018` → `PASS`.
5. The raw 0019 file (line count must match). Expected: success, no rows.
6. `AFTER 0019` → `PASS`.
6a. The raw 0020 file. Expected: success, no rows. Then `AFTER 0020` → `PASS`.
7. Record both in the migration history (same pattern as Stage A, run only after step 6 passed):
   ```sql
   insert into supabase_migrations.schema_migrations (version, name, statements)
   select to_char(now() at time zone 'utc', 'YYYYMMDDHH24MISS'), 'ai_processing_agreement',
          array['-- supabase/migrations/0018_ai_processing_agreement.sql, SHA-256 <from §7>, applied in the SQL Editor (docs/release-runbook.md, Stage A2)']
   where exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'agreement_versions' and column_name = 'external_ai_processing')
     and not exists (select 1 from supabase_migrations.schema_migrations where name = 'ai_processing_agreement')
   returning version, name;
   ```
   then, a second or more later (the version is a timestamp):
   ```sql
   insert into supabase_migrations.schema_migrations (version, name, statements)
   select to_char(now() at time zone 'utc', 'YYYYMMDDHH24MISS'), 'gemini_free_tier_agreement',
          array['-- supabase/migrations/0019_gemini_free_tier_agreement.sql, SHA-256 <from §7>, applied in the SQL Editor (docs/release-runbook.md, Stage A2)']
   where exists (select 1 from pg_constraint where conname = 'agreement_versions_external_ai_processing_check' and pg_get_constraintdef(oid) like '%gemini_api_unpaid%')
     and not exists (select 1 from supabase_migrations.schema_migrations where name = 'gemini_free_tier_agreement')
   returning version, name;
   ```
   and likewise `'free_tier_full_document_agreement'` for 0020, guarded by `exists (select 1 from agreement_versions where id = 'submission-terms-2026-10-04-v4-en')`.
8. `DATA FINGERPRINT` again → identical to step 2 (if not, check `max_created` / `max_confirmed` for a real submission in between).

Stop conditions are those of Stage A. **Rollback:** not expected; the rollback notes of 0020, then 0019, then 0018, only with their application reverted.

### Stages B + D — the release session (one session; replaces the separate stages B and D)

**Why one session.** The release code reads only papers whose acceptance covers the arrangement the server attests (0018–0020). Deploying it while the legacy form is still served, or before version 4 is active, would give **every** new submission manual entry: Gemini reading would be switched off, against the founder's requirement. Activating version 3 while the old code is live would show nobody anything (the old code never reads agreements), so the order below never disables reading and never presents terms that do not describe what is done.

**Preconditions:** Stage A2 done; H12 passed on the Preview (mock provider); **R1 passed** (a real Gemini test, §6) or the founder explicitly accepts that step 5 below is the first real test; the founder approved agreement **version 4** (EN + AR; D2); the free-tier limitations in `docs/legal/README.md` ("Version 4") accepted (D1).

1. **Production environment** (Vercel → Production scope; takes effect only at the next deploy, `f45dc690` ignores all of them):
   `EXTRACTION_MODE=automatic`, `GEMINI_DATA_TERMS=unpaid` (the confirmed arrangement), `SUBMISSION_TOKEN_SECRET=<random 32+ bytes>`, `SUBMISSION_ACCEPTANCE_FLOW=enabled`.
   Keep `AI_PROVIDER`, `GEMINI_API_KEY` and `GEMINI_MODEL` exactly as they are (`gemini`, `gemini-3.5-flash-lite`, the working model). Leave `ADMIN_REVIEW`, `PUBLIC_RESEARCH`, `PUBLIC_SITE_ORIGIN` unset.
   **Never** set `GEMINI_DATA_TERMS=paid` for this key: it would send whole pages under terms that do not apply.
2. **Database, immediately before the merge** (SQL Editor, production):
   ```sql
   begin;
   update agreement_versions set active = (id in ('submission-terms-2026-10-04-v4-en', 'submission-terms-2026-10-04-v4-ar'))
    where agreement_key = 'submission-terms';
   update extraction_policy set mode = 'automatic', changed_at = now();
   commit;
   select id, active, external_ai_processing from agreement_versions order by id;
   ```
   Expected: only the two `-v4-` rows active; the Initial Version and versions 2 and 3 inactive (inactive rows are evidence). Harmless to `f45dc690`, which reads neither table.
3. **Merge** (decision D5; recommended: one final production deploy). The first production build serves the new form with version 4.
4. **Verify the deployment**: deployment commit = merged head; `/submit` shows one unchecked acceptance box, "Read my document with Gemini (recommended)" selected, "Enter details manually" as the alternative, and the free-tier explanation; `/admin` and `/research` 404.
5. **Three real submissions with the founder's own synthetic test documents** (invented names; never a real person's document):
   (a) Gemini chosen, a text PDF → "Reading your research" → review with authors and supervisor suggested → Confirm → thank-you; `ai_generations` rows with `provider = 'gemini'` and the Production model;
   (b) "Enter details manually" chosen → no `/api/extract` work and **no** `ai_generations` row; its acceptance shows `processing_choice = 'manual'`;
   (c) a scanned PDF → read like any other PDF → review → Confirm.
6. Stage E follows (keep the D→E window short).

**In flight at the switch:** a paper submitted on the old form just before the deploy and opened just after it is stamped `manual` (0018) and gets hand entry; nothing is sent for it. Between steps 2 and 3 the old code still reads every new paper as it does today (whole pages, under the free tier); doing 2 and 3 back to back keeps that to minutes.

**Rollback, by speed:** `update extraction_policy set mode = 'manual', changed_at = now();` (immediate, new submissions); unset `GEMINI_DATA_TERMS` and redeploy (nothing is sent to Gemini at all; everyone gets hand entry); unset `SUBMISSION_ACCEPTANCE_FLOW` and redeploy (legacy form, hand entry). Promoting `f45dc690` back restores its **whole-document** free-tier reading, so it is the last resort, not the first. Deactivating the agreement stops new offers; acceptances already recorded stay.

**Superseded and removed:** the paid-only plan (version 2, `GEMINI_DATA_TERMS=paid`) and the excerpt-only plan (version 3, minimized excerpt, test-project script `test-project-activate-v3.sql`). Neither is to be used.

### Stage E — cutover: 0014
Right after D verifies (keep the D→E window short; acceptance is not enforced until E). Apply `0014_close_legacy_submission_path.sql`; it aborts with a named reason unless safe.
Verify from outside: anonymous upload to `papers` refused; anonymous `submit_paper` refused; a signed submission still completes; fingerprint includes `0014`.
Rollback: the emergency block at the bottom of 0014, only together with turning the flag off again. Never a resting state. **After 0014, never promote `f45dc690` on its own**: it uploads anonymously and calls `submit_paper` from the browser, so its form would fail. Prefer the levers that keep the new code (`extraction_policy` manual; unset `GEMINI_DATA_TERMS` and redeploy); restoring the old code also needs the emergency block (which reopens the acceptance bypass).

### Stage F — administrators
1. Auth → Settings: disable sign-ups; keep email confirmation; consider MFA.
2. Auth → Users → add the founder's account; confirm; copy its id.
3. `select bootstrap_first_administrator('<id>');` (owner only; refuses if an admin exists).
4. `ADMIN_REVIEW=enabled`, redeploy; sign in at `/admin`.
5. Only when the founder wants volunteers to start (D3 wording approved 31 December 2026): `update confidentiality_versions set active = (id = 'volunteer-confidentiality-2026-12-31');` after migration 0025. Until then volunteers cannot open submissions; administrators can work.
Rollback: unset `ADMIN_REVIEW`, redeploy (data kept, audited).

### Stage G — public site (UofK, metadata + abstract only)
1. Administrators review and approve eligible UofK records (confirmed metadata, permission evidence per `docs/admin-review.md`). Legacy papers carry legacy consent only; approve only what the reviewer can justify from that evidence.
2. Soft launch: `PUBLIC_RESEARCH=enabled`, `PUBLIC_SITE_ORIGIN` unset (no indexing, empty sitemap, citations without URL). Or set the permanent origin first (D6) — changing it later breaks citations already copied.
3. Redeploy. Verify one public record, one withdrawn record, `robots.txt`, `sitemap.xml`, bucket still private, full-text requests refused.
4. **Do not** lift `release_restrictions` `fulltext_legal_advice`.
Rollback: unset `PUBLIC_RESEARCH`, redeploy (everything 404s); withdraw individual records in `/admin`.

---

## 5. Environment variables: when each takes effect

| Variable | Stage | Takes effect | Unset means |
|---|---|---|---|
| `EXTRACTION_MODE` | release session (`automatic`) | next deploy; necessary, not sufficient: a paper is read only with an applicable acceptance (0018–0020) under the attested arrangement | manual (logged `extraction_mode_defaulted`) |
| `GEMINI_DATA_TERMS` | release session (`unpaid`, the confirmed arrangement) | next deploy; papers accepted under version 4 are read (the document itself). `paid` is **not** to be set for this key | nothing is sent to Gemini (`provider_terms_unattested`) |
| `SUBMISSION_TOKEN_SECRET` | release session | next deploy | new endpoints refuse to issue offers |
| `SUBMISSION_ACCEPTANCE_FLOW` | release session (`enabled`, set before the merge) | next deploy | legacy form, endpoints 404 |
| `ADMIN_REVIEW` | F | next deploy | `/admin` 404 |
| `PUBLIC_RESEARCH` | G | next deploy | public site 404 |
| `PUBLIC_SITE_ORIGIN` | G/D6 | next deploy | no canonical, no index, empty sitemap |
| `AI_PROVIDER`, `GEMINI_API_KEY`, `GEMINI_MODEL` | unchanged (`gemini`, `gemini-3.5-flash-lite`) | — | — |

Every Phase 3 variable must be **Production-scoped only** (not Preview), so previews stay inert until §2's branch-scoped values exist.

---

## 6. Hosted checks

Each runs against the §2 deployment `$PREVIEW` with `-H "x-vercel-protection-bypass: $BYPASS"`, only after `check-isolation.js --live` passes. Record commit SHA and deployment id with each result.

| # | Check | How | Pass when |
|---|---|---|---|
| H1 | Auth sign-in, staff authorization, cookies | test admin via `bootstrap_first_administrator` on the test project; sign in at `/admin`; a second non-staff test user | staff sees `/admin`; non-staff and anonymous get refused; session cookies `Secure; HttpOnly; SameSite`; `/admin` responses `no-store` |
| H2 | Signed upload restrictions | run the new form; replay the signed URL with a different path, a second PUT to the same path, and after expiry | only the issued path accepted; overwrite refused; expired URL refused at the stated time |
| H3 | Storage CORS | upload from the preview origin in a browser; `curl -X OPTIONS` with `Origin: $PREVIEW` and a foreign origin | preview origin allowed; browser upload succeeds |
| H4 | Finalization and recovery | submit; interrupt after upload, retry finalize; finalize twice | exactly one paper; retry recovers; second finalize idempotent |
| H5 | Legacy path closed | on the cutover-order database after 0014: anon `POST /storage/v1/object/papers/x` and `POST /rest/v1/rpc/submit_paper` with the anon key | both refused (403/401); signed submission still works |
| H6 | Manual mode, no AI | submit; inspect `ai_generations` and function logs | no provider call; manual details form served |
| H7 | Public eligibility on every path | synthetic UofK record approved; a non-UofK and an unapproved record | only the approved one appears in page, `/api`, search, sitemap, citation export, activity; others 404 everywhere |
| H8 | Withdrawal and download expiry | withdraw the approved record; reuse a download link issued before | page/search/sitemap drop it; old link refused after expiry |
| H9 | Hosted cache | `curl -I` public page and API before/after withdrawal | `Cache-Control` as documented; withdrawn content not served from cache |
| H10 | Trusted client address | send `x-forwarded-for: 1.2.3.4` repeatedly past the limit | Vercel's value wins (limit applies to the real address); if not, fix `lib/submission/routeHelpers.js` to prefer `x-vercel-forwarded-for` before release |
| H12 | **Mock provider.** Gemini default (full document), manual choice, agreement gate, scans, no premature thank-you | preview with 0018–0020 on the test project, **version 4** active (`supabase/release/test-project-activate-v4.sql`), policy automatic, `EXTRACTION_MODE=automatic`, `GEMINI_DATA_TERMS=unpaid`, `AI_PROVIDER=mock`, `ALLOW_PREVIEW_EXTRACTION=true` (branch-scoped); synthetic documents in `scripts/fixtures/synthetic/`; `scripts/hosted-verify-h12.js` | text PDF, Word file and scanned PDF read; review offers authors and supervisor; manual chosen: no `ai_generations` row; no thank-you before Confirm. **Proves our code paths only, not Gemini's behaviour.** |
| R1 | **Real Gemini** (before the release session) | **Minimum secure setup (founder, in the Vercel UI; the value is never shown to anyone else):** one new variable `GEMINI_API_KEY`, type **Sensitive**, environment **Preview** only, **Git branch `claude/phase3-release-prep`** only. The value may be the existing key or a second key created in the **same** Google AI Studio project (preferred: it can be deleted afterwards without touching Production); a separate Google project is optional — nothing technical requires it (same free-tier terms either way; a test uses about 5 requests of the project's free quota). Then the founder (or Claude, on approval) changes this branch's `AI_PROVIDER` from `mock` to `gemini`. **`GEMINI_MODEL` is not set for the branch**: the existing shared variable (Development/Preview/Production) already supplies Production's model, verified as `gemini-3.5-flash-lite` (all 18 Production calls since the variable was last set on 2026-09-21 recorded it). Redeploy the branch; synthetic documents only (invented people, consistent with Google's restriction) | the synthetic thesis PDF, Word file and scan are read with at most two requests each; answers parse; title, authors, supervisor, year, university, faculty, degree filled for the synthetic thesis. Afterwards: branch `AI_PROVIDER` back to `mock`, the branch `GEMINI_API_KEY` deleted (and the second key deleted in AI Studio, if one was made), redeploy |
| H11 | Metrics timeout and staff exclusion | lock `activity_counts` in the test DB while loading a page; view as signed-in staff | page renders within ~400 ms budget with "counts unavailable"; staff views not counted |

Full-text checks (H7/H8 document parts) only on synthetic records in the test project, by lifting the restriction **there only**.

---

## 7. Record of hosted results

| Check | Commit | Deployment | Test project ref | Result | Date |
|---|---|---|---|---|---|
| Stage A rehearsal (hosted) | schema `f45dc690` + migrations `b4397b93` | — | `qwxfxckrabvuvuzidxuo` | **pass**: fingerprint `0011 0012 0013 0015 0016 0017`; `extraction_policy`=manual; both agreements inactive; 0 staff; `fulltext_legal_advice` active; anon still has `submit_paper` | 2026-09-30 |
| H5 before 0014 | same | — | same | **as expected (open)**: anon upload 200; same-path overwrite refused (409 `KeyAlreadyExists`); anon `submit_paper` 200; anon `select` on `papers` → `[]` (RLS) | 2026-09-30 |
| H5 after 0014 (database/gateway half) | 0014 @ `b4397b93` | — | same | **pass**: anon upload 403 (RLS); anon `submit_paper` 401/42501; `bootstrap_first_administrator` and `public_catalogue` not callable via API (42501) | 2026-09-30 |
| H3 CORS preflight (Storage) — **preflight only** | — | — | same | **observed** (does not prove an actual browser upload succeeds; that remains part of H2/H3): `access-control-allow-origin: *` for the preview origin **and for a foreign origin** — browser uploads will work; origin is no protection, the signed token is | 2026-09-30 |
| `check-isolation.js` on the branch preview values | `b4397b93`+ | — | same | **fails closed as designed**: URL and anon key name the test project; mock, manual, no Gemini key; `SUPABASE_SERVICE_ROLE_KEY is not set` | 2026-09-30 |
| Preview wiring | `7ed511ed` | `dpl_8mmgqqDg4n8G8joTwcjAfQxJTifW` (branch alias `research-platform-5zpu-git-claude-phase3-release-prep-samer22.vercel.app`) | same | **observed**: deployment built from the candidate commit with the branch-scoped variables; `/research` 200 with `robots: noindex` / `x-robots-tag: noindex` (no origin), `cache-control: private, no-store`, and an honest "catalogue could not be loaded" message (server routes lack the service key) — no production data reachable | 2026-09-30 |
| Prerequisites re-verified | `7fa1a6da` | latest branch deployment `dpl_HUQo7puRYZmeZd83VgZnNYzbrgcB` (built 2026-09-30, no redeploy since) | same | **not met**: no `SUPABASE_SERVICE_ROLE_KEY` exists for Preview/branch `claude/phase3-release-prep` (the only one is the original Production-scoped variable); the container's proxy still answers 403 to CONNECT for `qwxfxckrabvuvuzidxuo.supabase.co`, `mzpkiuovjppmavqkppem.supabase.co` and the branch preview host. `check-isolation.js --live` therefore cannot run, and no application test writes were made | 2026-10-01 |
| `check-isolation.js --live` (both credentials) | script `3c22c729` (SHA-256 `db4759fe…c5038`) | preview `dpl_D7FPYDy9e7fabs3PH8UdqyT8HCUF` (`3c22c729`, branch-scoped `SUPABASE_SERVICE_ROLE_KEY` added 2026-10-02) | same | **PASS**, run by Samer locally (Windows PowerShell; key entered at a hidden prompt, never saved or printed; both keys verified to name `qwxfxckrabvuvuzidxuo` before the run). Earlier attempts with production keys correctly returned FAIL. Server routes on the preview read the test catalogue (`public_catalogue`, 0016-only) | 2026-10-02 |
| Exposed synthetic token | — | — | same | **invalidated**: the one synthetic paper's `confirmation_token_hash` replaced with the hash of a fresh random value that was never returned or stored; the old token is rejected by `get_paper_for_confirmation` | 2026-10-01 |
| Database HTTP helper | — | — | same | `release_test.call` disabled (body raises; EXECUTE revoked from every API role) so hosted HTTP checks cannot bypass network policy; `run_remote` kept for applying repository SQL | 2026-10-01 |
| Preview access for hosted checks | `daed2b35` (code identical to `3c22c729`) | **`dpl_AsGpKUfwJ4u7Y77DNHzfgoKJB2Bx`** (`research-platform-5zpu-1mnde5e7o-samer22.vercel.app`), pinned for every check below | `qwxfxckrabvuvuzidxuo` | temporary Vercel automation bypass created for these checks and **revoked afterwards**; test agreements activated in the test project only | 2026-10-02 |
| **H10** trusted client address | same | same | same | **pass**: six requests all claiming `x-forwarded-for: 198.51.100.7` produced 4 rate-limit keys (the container's real egress pool), not 1 — Vercel replaces the client's header. (A first run with five *different* spoofed values gave 5 keys; a control run without spoofing showed the container egresses from several addresses, so that run was inconclusive.) | 2026-10-02 |
| **H3** browser upload + CORS | same | same | same | **pass**: real Chromium on the preview origin: terms → intent (201) → cross-origin PUT to the signed Storage URL **200** → finalize 200, decision `manual`, `extraction.mayStart=false` | 2026-10-02 |
| **H2** signed upload | same | same | same | **pass**: other path with the same token refused (400); anonymous direct upload refused (403); issued path accepted; overwrite via the same authorization refused even with upsert (409); hosted Storage issues the authorization for **120 minutes**. Post-expiry attempt: see the next row | 2026-10-02 |
| **H2** actual authorization expiry | — | authorization issued by `dpl_68qK…` at 15:19 UTC, expiring 17:19:05 UTC; never used before expiry | same | **pass**: upload attempted with the original token at 17:20:32 UTC (87 s after expiry) → **refused, 400 `"exp" claim timestamp check failed`**; no object exists at the path; the acceptance's recorded `upload_authorization_expires_at` (17:19:05 UTC) matches the token's own expiry | 2026-10-02 |
| **H4** finalize and recovery | same | same | same | **pass**: finalize before the upload 409 `upload_missing`, then succeeds after upload; wrong intent token 404; two concurrent finalizes + a retry return one paper and the same confirmation token (`alreadyFinalized`) | 2026-10-02 |
| **H6** manual mode, no AI | same | same | same | **pass**: `/api/extract` returns 200 `{mode:"manual", recorded:true}` (documented M1 behaviour, not an error); `ai_generations` stays 0; no extraction started | 2026-10-02 |
| **H5** after cutover | same | same | same | **pass**: anonymous `submit_paper` refused (42501) while signed submissions complete (H3/H4) | 2026-10-02 |
| **H1** Auth, staff, cookies | same | same | same | **pass** (synthetic users created in the test project's `auth.users`; GoTrue rejects `example.test` at sign-up): password sign-in 200, wrong password 400; admin `me` 200, signed-in non-staff 403, anonymous 401, forged signature 401; admin responses `no-store` + `noindex, nofollow`; staff-exclusion cookie `Secure; HttpOnly; SameSite=Lax`, value `v1.<exp>.<sig>` without the user id, anonymous 401, the cookie alone grants no admin access | 2026-10-02 |
| **H7** public eligibility | same | same | same | **pass**: non-UofK record cannot be approved (422 `preconditions_failed`); search lists exactly the approved records; page/API show no email, phone, review note, paper id, storage path or token (the footer's published platform number excluded); RIS and BibTeX 200; abstract-only record never serves a file (404); full text 404 while the legal restriction is active and the page does not link it; unknown ids 404 on page, API, cite, file; sitemap lists no records without an origin; robots disallows `/confirm/`, `/admin`, `/api/` | 2026-10-02 |
| **H7** full text (restriction lifted **in the test database only**, then restored) | same | same | same | **pass**: HEAD issues no link; GET 303 to a signed Storage link; file served (`%PDF-`); the public object URL refused (400). Restriction `fulltext_legal_advice` re-activated afterwards | 2026-10-02 |
| **H8** withdrawal + signed-link expiry | same | same | same | **pass**: withdrawal makes page, API, citation and file 404 immediately and removes the record from search and sitemap; an already-issued 60 s signed link kept working inside its lifetime (documented exposure window) and was refused (400) at 66 s | 2026-10-02 |
| **H9** hosted caching | same | same | same | **pass**: public page `private, no-cache, no-store`, API `no-store`, `x-vercel-cache: MISS`; no stale content after withdrawal | 2026-10-02 |
| **H11** metrics timeout + staff exclusion | same | same | same | **pass (safety), finding (coverage)**: with `activity_counts`/`activity_dedup` locked, the page rendered in 1.2 s with "Activity counts are not available right now." and a citation export returned in 0.8 s; staff-cookie events not counted; HEAD records nothing. **Finding:** without any lock, 5 of ~8 event writes logged `activity_timed_out` — functions run in `iad1` (Washington) and the database in `eu-central-1` (Frankfurt), so several round trips exceed the 400 ms budget. Counts are never faked, but most activity would go uncounted. Fix before relying on counts: set the Vercel Function Region to `fra1` (one region, available on the free plan), then re-run H11 | 2026-10-02 |
| **Regions verified** | — | production `dpl_5QKkcSogvP1pm6dx54kavRa91ijK` (`f45dc690`) runs in **`iad1`**; test and production Supabase are **`eu-central-1`** | both | the live site already crosses the Atlantic for every database call | 2026-10-02 |
| **H11 re-run on `fra1`** | `70d88ef3` (adds `vercel.json` `"regions": ["fra1"]`, branch only) | **`dpl_68qKpVFHM4nKKdAW22QtCuj3YTd1`** (`regions: fra1`); production deployment unchanged (still `iad1`, `f45dc690`) | `qwxfxckrabvuvuzidxuo` | **pass**: 30 ordinary page-view events from distinct browser clients → **30/30 recorded**, median 209 ms; 10 citation exports 200, median 221 ms; **0** `activity_timed_out` log lines. Same load against the `iad1` deployment `dpl_AsGp…` minutes later: **7/30 recorded**, median 469 ms; citations median 577 ms; **28** timeouts (23 events + 5 citations). The database later showed 16 page views and 4 citations from that iad1 run landing *after* the request had reported a timeout — the documented "write may complete after the caller stops waiting"; no response claimed them. With the metrics tables locked on `fra1`: page 200 in 1.1 s with "Activity counts are not available right now.", citation 200 in 1.05 s. The 400 ms budget is kept; no code change is supported by the evidence | 2026-10-02 |
| **Stage A rehearsal, production-shaped data** | migrations as in §4 Stage A; schema `f45dc690` | local Postgres 16 + Supabase default grants (`scripts/rehearse-stage-a.sh`) | — | **pass**: PREFLIGHT and every AFTER block PASS; data fingerprint identical before/after; as `anon`: direct reads 0 rows, wrong and bare-UUID tokens refused, correct token reads, `f45dc690`'s exact confirmation payload succeeds (Facebook ignored, `٢٠١٩م` → 2019), legacy `submit_paper` works and is stamped `manual`, new tables denied | 2026-10-02 |
| **Stage A checks on hosted Postgres 17** | `supabase/release/stage-a-checks.sql` | test project (has 0014 + synthetic activity) | `qwxfxckrabvuvuzidxuo` | **runs and catches deviations**: `AFTER 0017` reports exactly the expected differences there (0014 present, activity rows, test agreements active, old path closed, fewer rows) and no unexpected browser grants | 2026-10-02 |
| **Production preflight (read-only)** | — | production `mzpkiuovjppmavqkppem` | — | **PREFLIGHT PASS**; data fingerprint `ece227369f14ec7f3639362b4c011dbf` (35 papers, last created/confirmed 2026-09-25) | 2026-10-02 |
| **Stage A on production** | the six files at `a655171f` (SHA-256 as in §4), run by the founder in the SQL Editor; the connector's `apply_migration` timed out twice (60 s) with nothing reaching the database (no objects, history, session, lock or Postgres log entry), so it was not used | production `mzpkiuovjppmavqkppem` | — | **pass**: PREFLIGHT PASS; every `AFTER` block PASS; final `AFTER 0017` PASS re-run independently (applied `0011 0012 0013 0015 0016 0017`, 28 tables, `extraction_policy`=manual, 0 active agreements, activity tables empty, old anonymous path open, bucket private, no unexpected browser grants); data fingerprint **identical** before and after (`98f41ac36a059f87c83cf3141014ac1c`, 36 papers — one real submission on 2026-10-03 21:14 UTC came before the baseline); 0 existing papers stamped or marked manual; 0 `linkedin_public`; as `anon`: 0 rows from `papers`, wrong token refused, no access to `agreement_versions`/`public_records`/`staff_members`. Migration history recorded by hand per file (name + SHA-256): `manual_entry` 20261004004826, `submission_acceptance` 20261004010011, `linkedin_visibility_declared_authors` 20261004010056, `admin_review` 20261004010137, `public_research` 20261004010216, `activity_metrics` 20261004010253 | 2026-10-04 |
| **Stage A2 files** | `0018_ai_processing_agreement.sql` (465 lines, SHA-256 `78f86cd86a2e349d56d0c257df9353198036bfb6c33730539e6913062ef95d26`) (earlier rehearsal at `dbacda27`; 0019 was corrected at `2805bac0` and 0020 added at `c0dc1568`: current files, hashes and the record statements are pinned in `supabase/release/STAGE_A2_PACKAGE.md`) | local Postgres 16 (`scripts/rehearse-stage-a2.sh`, `scripts/rehearse-release.sh`, `supabase/tests/run-0012.sh`) | — | **pass**: PREFLIGHT A2, AFTER 0018, AFTER 0019 PASS; data fingerprint identical; `f45dc690`'s browser calls work; legacy paper stamped manual; 0 existing papers readable; migrated (0011–0019 + 0014) = fresh install (3254 schema lines) | 2026-10-04 |
| **0018 and 0019 on the test project** | 0018 @ `8b96303a` (md5 `436551d2…`), 0019 @ `dbacda27` (md5 `f7f4ef06…`), fetched by `release_test.run_remote` after the connector's `apply_migration` timed out (60 s, nothing applied) | — | `qwxfxckrabvuvuzidxuo` | **applied**: versions 2 and 3 seeded inactive, both arrangement constraints present; 7 papers and 5 acceptances unchanged, none with an AI arrangement, none readable; `external_ai_permission` not executable by `anon` | 2026-10-04 |
| **Preview prepared for H12 (mock provider)** | `dbacda27` | **`dpl_3iJY7Fn9BXhav8vrV6WEXnxtH82G`** (`research-platform-5zpu-8n90ugav4-samer22.vercel.app`, redeploy, `fra1`, target preview) | same | branch-scoped Preview variables: `EXTRACTION_MODE=automatic`, `GEMINI_DATA_TERMS=unpaid` (**mock-test configuration only**: `AI_PROVIDER=mock`, nothing reaches Google), `ALLOW_PREVIEW_EXTRACTION=true`. Waiting on `supabase/release/test-project-activate-v3.sql` (founder, SQL Editor) before H12 runs | 2026-10-04 |
| **Local equivalents of H12 (mock provider)** | `dbacda27` build | local Supabase stack (0011–0013, 0015–0019, version 3 active, `GEMINI_DATA_TERMS=unpaid`) | — | **pass**: 25/25 browser checks (the built server sent one text excerpt with none of the fixtures' names, emails, phones or IDs; a scan sent nothing; hand entry with its own note); 7/7 flow-timing checks (no thank-you before Confirm in any scenario, legacy form included) | 2026-10-04 |
| H12 hosted (mock provider), **superseded** (excerpt design, withdrawn) | `2805bac0` (name refusal; corrected version 3, EN `503bcdc5…`, AR `aef0ced4…`) | **`dpl_67pdFZtABN7CdsD8LfAh6oueo9Xx`** (`research-platform-5zpu-5lbnevlh9-samer22.vercel.app`, preview) | `qwxfxckrabvuvuzidxuo` (version 3 active and policy automatic by the founder's `test-project-activate-v3.sql`; corrected 0019 re-applied via `run_remote` @ `2805bac0`, md5 `6eb1201a…`, which brought the unaccepted version 3 rows to the corrected text) | **6/6 pass** (`scripts/hosted-verify-h12.js`): text PDF and Word file read in 1 pass, confirmation read in excerpt scope with no stored excerpt served; manual choice recorded with the paper, nothing sent; scanned PDF and a title naming a person refused (`excerpt_unavailable`), nothing sent; browser at 390 px: free-tier explanation shown, Gemini preselected, box unchecked, 87 samples over 4.6 s with no thank-you before Confirm. Database: stored excerpts contain none of the fixtures' personal details; refusals record `no_text_layer` / `possible_personal_name` with provider `none`; manual: no `ai_generations` row. Temporary automation bypass created for the run and **revoked** (302 afterwards). **Mock provider only: says nothing about real Gemini (R1)** | 2026-10-04 |
| **H12 hosted (mock provider), version 4** | `c0dc1568` (full-document extraction restored; version 4, EN `fce461b4…`, AR `8b3c313e…`); script at `4a3b83ef` | **`dpl_8zLRef8FBUyWSwjt35eThFeKg6un`** (`research-platform-5zpu-8o0b4jmul-samer22.vercel.app`, preview) | `qwxfxckrabvuvuzidxuo` (0020 via `run_remote` @ `c0dc1568`; version 4 activated and policy automatic by `test-project-activate-v4.sql` @ `fd4b69d9`; acceptances 16, papers 18 unchanged by it) | **5/5 pass** (`scripts/hosted-verify-h12.js`): text PDF read in 2 passes with researchers and supervisor found; Word file read in 2 passes; manual choice recorded with the paper, nothing sent; scanned PDF read; browser at 390 px: free-tier explanation shown, Gemini preselected, box unchecked, 97 samples over 5.2 s with no thank-you before Confirm, thank-you after. Temporary automation bypass created for the run and **revoked**. **Mock provider only: says nothing about real Gemini (R1: see the row below)** | 2026-10-04 |
| **R1 real Gemini** | `9bdaa0e1` (app code as `c0dc1568`) | **`dpl_W5eP6FdVxuM7c6enKfCckJSZcfeW`** (`research-platform-5zpu-lrb5v6ul6-samer22.vercel.app`, preview; branch `AI_PROVIDER=gemini` temporarily, founder's branch-scoped Sensitive `GEMINI_API_KEY`, shared `GEMINI_MODEL` unchanged) | `qwxfxckrabvuvuzidxuo` (version 4 active, policy automatic) | **pass, 4/4** (`HV_SKIP=pdf scripts/hosted-verify-h12.js`; the browser check is the text-PDF check). **3 Gemini requests in total**, each 1 pass, `finishReason STOP`, `model_used gemini-3.5-flash-lite`, no quota or provider error. Text PDF (browser): thesis, 9/10 fields, author Amna Osman Elhassan, supervisor Dr. Kamal Eldin Yousif, abstract found; Word file: thesis, 9/10, same author and supervisor; **scanned PDF: read from the image**, thesis, 7/10 (title, year, University of Khartoum, faculty, degree, author, supervisor; abstract not on the scanned page). Manual choice: no `ai_generations` row, no request. Browser at 390 px: review shown, 210 samples over 11.0 s with no thank-you before Confirm, thank-you after. Temporary bypass created and **revoked**; branch `AI_PROVIDER` restored to `mock` afterwards and verified on `dpl_GjRodmKFdkjfzoFqtHWanPVM8bkF` @ `cae46ad1` (one Word-file check recorded `provider mock`; bypass revoked). **Note:** besides the branch-scoped key, a second Preview `GEMINI_API_KEY` with **no Git branch** was created at the same moment; it reaches every Preview deployment of any branch. Recommended: the founder deletes it (and the branch-scoped one once R1 is no longer needed). **Update 2026-10-05:** the original branch-scoped entry was deleted and `2PBhcD9zqqab75xA` was re-scoped to this branch at 23:35 UTC, so other branches no longer receive it; the entry itself and the Preview deployments built while it applied to every branch are listed for deletion in §8 | 2026-10-04 |
| **Stage A2 on production** | the files at `50d7d17f` (`supabase/release/stage-a2-production/`; SHA-256 in `supabase/release/STAGE_A2_PACKAGE.md`), run by the founder in the SQL Editor | production `mzpkiuovjppmavqkppem` | — | **pass, 13/13**: 01 PREFLIGHT PASS (`0011 0012 0013 0015 0016 0017`, 28 tables, 2 agreements, 0 acceptances, policy manual); 02 baseline: data `98f41ac3…`, records `501e07b6…`, agreements `6d37e819…`, acceptances `d41d8cd9…` (none), 36 papers, 62 researchers, 72 AI-history rows, last paper 2026-10-03 21:14 UTC; 03/06/09 success; 04/07/10 PASS (28 tables, 0 active, 0 readable papers); history `20261004235019` `ai_processing_agreement`, `20261004235055` `gemini_free_tier_agreement`, `20261004235147` `free_tier_full_document_agreement`; 12 identical to 02 except `agreements_new` 0 → 6 (`agreements_active` 0); 13 PASS (0 active, 0 readable, 3 recorded) | 2026-10-04 |
| **Stage A2 independent check (read-only)** | — | production `mzpkiuovjppmavqkppem`; Vercel production `dpl_AbLbM1G3PTBSWt6MSBbn4vTEUa3E` (`f45dc690`) | — | **pass** (2026-10-05 00:03 UTC, every query in `begin read only … rollback`): final verification PASS; baseline identical to the founder's file 12 in every column; history rows carry each file's exact SHA-256; the 8 agreement rows' full hashes equal the repository texts, all inactive; the five functions 0018/0019 install (`create_submission_intent`, `finalize_submission_intent`, `stamp_submission_extraction_policy`, `external_ai_permission`, `get_paper_for_confirmation`) are identical to the test project's once the carriage returns added by the SQL Editor paste are removed (same `search_path`, security definer, volatility; no string literal spans a line, so behaviour is identical); trigger `papers_stamp_extraction_policy` present; as `anon`: 0 papers visible, a wrong confirmation token refused, `get_paper_for_confirmation(p_token)`, `confirm_researcher_metadata(p_token, p_researchers, p_corrections)` and `submit_paper(…)` callable with `f45dc690`'s exact signatures, `external_ai_permission` and the agreement/acceptance tables closed; live site `/` and `/submit` 200; Production environment variables unchanged (ids and timestamps) | 2026-10-05 |
| **Release session (B + D) on production** | `15f94476` = merge of #16 (stack #16–#23 merged top-down into their bases, then #16 into `research-platform`; CI `test` green on `53757415` and on #16's head `3bd66033`) | **`dpl_HLAiNGzahHCpqG11DmhQN2LSYmP6`** (production, `fra1`, READY 05:44 UTC); previous `dpl_AbLbM1G3PTBSWt6MSBbn4vTEUa3E` | production `mzpkiuovjppmavqkppem` | **done**: before the merge — Stage A2 state re-checked (both `-v4-` rows inactive with hashes `fce461b4…`/`8b3c313e…` = repository texts, 0 acceptances, 36 papers, last paper 2026-10-03); four Production variables set; then, immediately before the merge, Version 4 activated and policy set to automatic in one guarded transaction (05:40:50 UTC; only the two `-v4-` rows active). First new build served the acceptance form with Version 4. No genuine submission arrived during the switch | 2026-10-05 |
| **Production verification (real Gemini, synthetic documents)** | `scripts/production-verify-release.js` @ `53757415` | `research-platform-5zpu.vercel.app` | production | **4/4 pass** (run `20261005-c25908`): `/api/submissions/terms` offers exactly Version 4 EN + AR, served texts hash to `fce461b4…`/`8b3c313e…`; `/admin` and `/research` 404; `/submit`: one unchecked box, Gemini preselected, manual alternative, free-tier text, no legacy form. Three submissions by "Synthetic Release Check" (`release-check-*@example.invalid`, documents stamped SYNTHETIC on page 1): **text PDF** — read in 1 Gemini pass (`gemini-3.5-flash-lite`), thesis, 9/10 fields, author and supervisor suggested, confirmed; **manual** — `processing_choice` manual, `manual_entry_source` researcher, **no `ai_generations` row**, confirmed; **scanned PDF** — 1 pass, 7/10 fields, title and author suggested, confirmed. Each acceptance: `finalized`, `submission-terms-2026-10-04-v4-en`, hash `fce461b4…`, `ai_processing_terms` `gemini_api_unpaid` (automatic) / null (manual). Thank-you never before Confirm (146/78/112 samples), shown after. Papers `9505ce4f…`, `a513dc03…`, `ee91732b…` (synthetic; kept, see §8) | 2026-10-05 |
| **0014 via the connector** | 0014 (SHA-256 `799c0207…`) | — | production | **timed out after 60 s; nothing applied** (policy and `submit_paper` grant unchanged, no open transaction or lock on `storage.objects`); not retried. Package for the SQL Editor: `supabase/release/stage-e-production/` (preflight PASS and verify-before STOP checked read-only) | 2026-10-05 |
| **Stage E (0014) on production** | 0014 SHA-256 `799c0207…`, run by the founder in the SQL Editor (`supabase/release/stage-e-production/`) | production `dpl_ApgkE3aRmCmiNSs4C58YhpdytbQZ` (`15f94476`) | production | **pass**: preflight PASS; verify PASS; history `20261007130148 close_legacy_submission_path`. Independent re-check: policy gone, `submit_paper` not executable by browser roles, confirmation functions still open. From outside (run `20261007-169be9`): anonymous upload refused (403 RLS), anonymous `submit_paper` refused (42501); a signed manual submission completed (paper `ee2d09ae…`, synthetic, no AI call, confirmed, thank-you only after Confirm) | 2026-10-07 |

---

## 7a. The exposed production service-role key — founder decision: not rotated

**Decision (Samer, 2026-10-02): the Supabase keys will not be rotated or changed. Rotation is not a prerequisite for this release.** The sequence below is kept for reference only, in case that decision is revisited.

**Remaining risk, accepted.** Whoever obtains that key can read, change or delete any production data and files, bypassing RLS, from anywhere, without going through the application; nothing in this release limits that. After stage D the database will also hold submission acceptances, contact details and (later) reviewer records, which widens what the key reaches. Exposure points: this session's transcript and the PowerShell history on the founder's computer. Mitigations that need no key change: delete the PowerShell history (`Remove-Item (Get-PSReadLineOption).HistorySavePath`); do not paste the key anywhere else; Supabase → Logs (API / Postgres) can be reviewed for service-role requests not coming from Vercel. Revisit the decision before full-text release or if any unexplained data change appears.

On 2026-10-02 the production `service_role` key (legacy JWT, project `mzpkiuovjppmavqkppem`) and the production anon key were pasted into a terminal prompt and so appear in this session's transcript and in the founder's PowerShell history. Until rotated, anyone holding that key bypasses every RLS policy in production.

**Where the production key is used today**
- Vercel: `SUPABASE_SERVICE_ROLE_KEY`, Production target only (created 2026-09-22). Read server-side by `lib/supabaseAdminClient.js`.
- `lib/public/activity.js` falls back to it as an HMAC secret only when `SUBMISSION_TOKEN_SECRET` is unset (not relevant to the deployed `f45dc690`; set the secret in stage B).
- Not in GitHub Actions (`checks.yml` uses no secrets), not committed anywhere, not in Preview (the release branch's Preview uses the test project's key).
- The production **anon** key (`NEXT_PUBLIC_SUPABASE_ANON_KEY`, all environments except this branch's override) is signed by the same legacy JWT secret and is built into browser bundles, so rotating the legacy secret replaces it too.

**Reference sequence, not planned (legacy JWT secret rotation; the smallest change the deployed code is known to support).** It changes production settings and redeploys production, so it needs your explicit approval and is best done in a quiet hour. Production has 0 Auth users, so signing everyone out costs nothing.
1. Clear the PowerShell history: `Remove-Item (Get-PSReadLineOption).HistorySavePath`.
2. Supabase → production project → Settings → JWT Keys → rotate (generate a new) legacy JWT secret. From this moment the old anon **and** service keys stop working, and the live site cannot submit until step 4 finishes; have steps 3–4 ready.
3. Copy the new `anon` and `service_role` keys from Settings → API Keys (legacy tab). In Vercel, edit (do not add a second copy of) `SUPABASE_SERVICE_ROLE_KEY` (Production, Sensitive) and the shared `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Development/Preview/Production). Leave this branch's Preview overrides alone.
4. Redeploy the **current** production deployment (`f45dc690`) so both values take effect; anon is baked in at build time, so a redeploy is required, not optional.
5. Verify: run `scripts/check-isolation.js`-style probes with the **old** key against production (`/auth/v1/admin/users` must answer 401); load the production site and submit one synthetic document; confirm it appears in `papers`; delete it.
6. Rollback: there is no way back to the old secret, and none is wanted; if step 4 fails, fix the Vercel values and redeploy again.

**Alternative, later:** move to Supabase's new API keys (`sb_publishable_…` / `sb_secret_…`) and disable legacy keys. Test it on the test project first (the deployed code has not been exercised with non-JWT keys); it can follow the release.

## 8. Launch recommendation

Smallest dependable release (revised 2026-10-04, free tier confirmed): stages A→A2, then the release session (B + D), then E→G, with **Gemini reading the document by default under Google's free-tier terms** (manual entry always available), the **University of Khartoum** collection only, **metadata and abstracts** for records that meet the review rules, **full text off**, **no new AI**, `PUBLIC_SITE_ORIGIN` set only once the permanent domain is decided.

### Decisions for Samer
| # | Decision | Recommendation |
|---|---|---|
| D1 | The Gemini project's data-use arrangement | **Decided 2026-10-04: free tier (unpaid), no billing; Gemini reads the document itself.** Set `GEMINI_DATA_TERMS=unpaid` in the release session |
| D2 | Activate the submission agreement (EN/AR) | Approve **version 4** (`docs/legal/submission-terms.v4.*.md`), activate in the release session after H12 and R1; versions 1–3 stay inactive |
| D3 | Approve the volunteer confidentiality text | Review now; admins can work without it |
| D4 | Keep a private §8 request log | Start one (a private spreadsheet) before D |
| D5 | Merge strategy | One final production deploy |
| D6 | Permanent domain | Soft launch without origin, then decide |
| D7 | Authorize a free second Supabase project + branch-scoped preview variables (§2) | Done 2026-09-30/10-02 |
| D8 | Rotate the exposed production service-role key (§7a) | **Decided 2026-10-02: no rotation; risk accepted (§7a)** |

### Earlier blocker list (historical; use the current rollout section above)
1. Stages A, A2 and the release session (B + D) are **done** (§7): production serves `15f94476` with Version 4 and Gemini reading by default.
2. Stage E (0014) **done 2026-10-07**: the old anonymous path is closed. Rollback now never restores `f45dc690` alone (§4 stage E).
2a. **Preview cleanup (founder, Vercel dashboard):** the Preview variable `2PBhcD9zqqab75xA` is gone (checked 2026-10-05); six Preview deployments built while a Gemini key applied to Previews remain to be deleted (list in `supabase/release/stage-e-production/00_CHECKLIST.md` §B). Production variables and deployments are not touched.
2b. **Synthetic records:** papers `9505ce4f…`, `a513dc03…`, `ee91732b…`, `ee2d09ae…` (submitter "Synthetic Release Check", `release-check-*@example.invalid`) are release checks, not research. Kept (AI history is append-only); when administrators exist (stage F), withdraw or reject them in review so they are never published.
3. Later stages need their own approvals and founder decisions D3 (confidentiality text), D4 (request log), D6 (domain).
Not blockers: isolated hosted verification (complete, §7), activity counts (fixed by `fra1`, verified), key rotation (founder decision: not rotated; accepted risk in §7a).

### Pre-existing observations (not introduced by this release; no action needed for it)
- On the six original tables the browser roles hold Supabase's default grants (including `TRUNCATE`, which RLS does not cover). The API cannot issue `TRUNCATE`, so it is not reachable through the site; a later hardening migration can revoke these grants.
- `anon` can execute `normalize_year_text` (a pure year parser) and the trigger functions `prevent_premature_publish` / `stamp_submission_extraction_policy` (not callable directly). Harmless; listed so the Stage A checks' allow-list is explained.
- **Production reads every new paper with Gemini today** (`f45dc690`), and production's own history shows free-tier (unpaid) quota refusals on 2026-09-19/20/21; 18 further calls followed, the last on 2026-10-03. Those requests carried whole front pages under the free-tier terms, without an agreement that said so. The release session puts version 4 (which says so) in front of every automatic reading. Recorded here so the founder can decide whether anything is owed to those submitters.
