# Sudanese Academic Research Platform
## Handover for Claude Code

Prepared: 13 December 2026

Repository: https://github.com/samerawad2025-prog/research-platform  
Current production branch: research-platform  
Current production commit: edab96af2d22e4ab1b991dcc4a4bd0d38715bbf3  
Production deployment: dpl_GcLaaSoW99hLEGwB3g2RjA9pRKBQ  
Public site: https://research-platform-5zpu.vercel.app  
Admin: https://research-platform-5zpu.vercel.app/admin

This handover is newer than the historical HANDOVER.md and CLAUDE_CODE_HANDOVER.md. It records the work that happened after the founder moved from Claude Code to Codex and is intended to be read before continuing in Claude Code.

## 1. Startup instructions

1. Read this handover, AGENTS.md, CLAUDE.md, the dated top of CURRENT_STATUS.md, the newest release-runbook entry and PHASE_4_PLAN.md.
2. Also read docs/vision.md, docs/architecture.md, docs/database.md, docs/extraction-pipeline.md, docs/legal/README.md and docs/troubleshooting.md.
3. For adoption or directions work, read docs/pilot-kit.md, docs/pilot-invitations.md and docs/research-directions.md.
4. Confirm the branch and deployed commit through GitHub and Vercel before debugging. Deployment lag has been mistaken for a code bug several times.
5. Work cloud-only through GitHub, Vercel, Supabase and hosted CI. Do not require a local database, Docker, local server or local secret.
6. Start read-only. Make the smallest evidenced change, run hosted checks, verify the exact deployment and report the commit and remaining risks.
7. Do not merge, deploy Production, apply a migration, alter Production data, rotate keys, add a provider or contact users without explicit founder approval.
8. Never print or commit secrets, API keys, .env files, private confirmation links, personal data or .claude/settings.local.json.

Use the strongest available Claude model and highest practical effort for database, security, architecture and release work. A faster model is fine for read-only inspection or copy edits.

## 2. Product decisions

SARP is a low-budget bilingual repository for Sudanese academic research. Researchers submit PDF or DOCX files, Gemini extracts metadata, researchers correct it, and they confirm it. Submissions are open to any institution. The public launch is optimized for University of Khartoum and initially publishes approved UofK records.

The central product purpose is cumulative science: make earlier evidence, methods and stated limitations easier to find and use as a foundation for later work. Do not claim exhaustive novelty, originality, plagiarism detection, a field-wide gap or a systematic review from a small abstract collection.

Current founder decisions:

- Full-document Gemini extraction remains automatic and fast by default.
- Manual entry remains a small fallback.
- Gemini uses the reviewed free arrangement. Do not add a paid model or provider without a new decision.
- New V5 submissions use one combined checkbox for submission, automatic extraction, selected publication/sharing and public AI reader/article permission.
- V4 and earlier acceptances remain unchanged. Never infer a new permission from public status.
- Existing agreement text and acceptance hashes are immutable evidence.
- Admin actions are simple: approve, decline, archive and edit. The submitter is not automatically notified.
- Keep forms and admin pages short, bilingual and mobile-friendly. Avoid a forest of visible consent boxes.
- Articles are drafts until an administrator reviews and publishes them.
- Pilot participation is free and optional. Do not contact submitters or send invitations without explicit authorization.
- Avoid em dashes in user-facing copy.

The founder considers the research content non-sensitive and expected to become public, but consent still clearly discloses that content can be sent to Google under the free arrangement, that Google may use inputs and outputs to improve products and models, and that human reviewers may see them. Consent does not override provider restrictions.

## 3. Cloud resources

### GitHub

Repository: samerawad2025-prog/research-platform  
Default branch: research-platform  
Current head: edab96af2d22e4ab1b991dcc4a4bd0d38715bbf3

### Vercel

Team: team_Yo4otDpDQshuzho9JhD8ykzD  
Project: research-platform-5zpu  
Project ID: prj_4N8qhSrKCpNrM73qaYmErJa6cu90  
Production alias: https://research-platform-5zpu.vercel.app  
Latest Production deployment: dpl_GcLaaSoW99hLEGwB3g2RjA9pRKBQ  
That deployment is READY and points to the current production branch head.

Never print environment values. Inspect names and scopes only when needed. Production contains the Supabase URL and browser key, a server-only service role key, the Gemini key, submission token secret, model settings and feature flags.

### Supabase

Production project: mzpkiuovjppmavqkppem  
Test project: qwxfxckrabvuvuzidxuo

Use the Supabase connector for read-only queries and approved migrations. Never run supabase/schema.sql on Production. Every live schema change must be a new forward migration.

Production has RLS on public tables. Browser access is limited to the intended RPCs and signed flows. A daily GitHub Actions request keeps the free-plan Production database active; do not remove it without discussion.

### Administrator

The administrator account is live and tested. The founder-admin email is already configured in the service. Do not reproduce the address or ask for the password in code, a file or a message.

## 4. Phase status

Phases 1, 2 and 3 are complete and live:

1. Secure submission and upload.
2. Full-document Gemini extraction, researcher review and confirmation, with manual fallback.
3. Admin review, publication eligibility, UofK-first public catalogue, browse/search/filtering, citation export, signed file access and aggregate activity metrics.

Phase 4 is in progress. Released work includes:

- Clear publication decisions and private author status.
- Simplified bilingual administrator review.
- Navy, gold and Nile-confluence public styling.
- Question discovery at /research/discover.
- Curated source-linked research directions at /research/directions.
- Two-study and earlier multi-study comparison infrastructure.
- Exact source quotations and source-language attribution.
- Bilingual reading briefs and follow-up planning exports.
- Single-study follow-up planning.
- On-demand public AI reader for papers with explicit permission.
- Bilingual AI article drafts with editorial review before publication.
- V5 one-checkbox consent.
- Bounded deadlines, rate limits, overload fallback and structured failure logging.
- A manual live reader-quality workflow.
- An administrator-only scorecard at /admin/scorecard.
- Rejection failure codes for not-research and unsupported-file cases.
- Next.js 16.5.1 and React 19.3.1 security updates.
- DOCX pass-2 cover-page context for unmatched fields.

Phase 4 M2 is not complete. The pilot kit and invitations are ready, but no invitations or sessions have been sent. M2 completes only after genuine sessions, private findings and a findings review. The founder can continue technical work without recruiting anyone.

## 5. Genuine Production records

Current status records three genuine public studies:

- frsp3vfhk6zq: industrial SME recovery ecosystem in post-conflict Khartoum. Reader eligible.
- 3tgtqz6e69bf: Financial Dynamics, Technology, and Sustainability in African Economies. Public under V4, without later reader permission.
- k2yv2v9p69bn: University of Khartoum thesis on Sudanese insurers during 2021 to 2025. V5, approved and reader eligible.

Use public IDs only for operational queries. Never expose private confirmation tokens or contact details.

The first genuine two-study comparison ran on 12 December. Arabic output returned exact quotations attributed to both studies and kept methods distinct. The English comparison hit the old 25-second deadline, so comparison now has a 50-second provider deadline, a 60-second route limit and a 60-second browser wait. Supervisor review is still needed.

The scorecard is released but has not yet been run against Production data. It reports counts only, not titles, names, contacts, IDs or tokens, and refuses volunteers/non-staff before table reads.

## 6. Current AI behavior

### Extraction

- Full-document Gemini extraction is the automatic default.
- The orchestrator permits at most two provider calls per extraction.
- Pass 2 is only for missing fields and never discards a successful pass-1 result.
- Scanned PDFs use the existing full-document route.
- Manual metadata entry is a fallback.
- ai_generations is append-only.
- Distinct failure types remain distinct.
- Any added JSON field must be named explicitly in the prompt and validated.

### Reader

The public reader receives only the approved public title and abstract fields, including approved Arabic abstract when available. It never receives the private file, contacts, extraction history or unpublished material.

The server checks public eligibility, latest explicit permission, source freshness, question limits, rate limits, one to four sourced claims, exact quote presence and insufficient evidence. Quote presence does not prove semantic entailment. The reader is not a systematic review, originality detector, field-wide gap engine or professional advice service.

The Production reader/article model is gemini-4-hydrogen. Extraction remains gemini-3.5-flash-lite. The model whitelist accepts reviewed free models only. If Google returns a 500 or 503 overload, the reader/article path retries once with the extraction model inside the same deadline. Paid Gemini models are refused. Do not change this configuration without checking the current environment and free-tier decision.

### Articles

Article generation is admin-only and requires a public paper, a public abstract and explicit reader/article permission. It saves a draft, never an automatic publication.

The prompt requests a grounded hook, clear evidence-based explanation, separation of proposed approaches from tested outcomes, a supported closing and natural Arabic academic journalism. The platform adds its verified original-research link and a short invitation to submit research. The model must not invent links, citations, facts, anecdotes, limitations or page numbers.

### Cumulative directions

The current directions page is a curated evidence-card pilot. Each card has exact abstract passages, source hashes, source count, coverage date, feasibility notes and supervisor questions. It distinguishes a stated limitation from an inferred opportunity and says “A possible research direction based on the sources reviewed.” A single abstract is a starting point, not evidence of a field-wide gap.

Every source is rechecked on each request. A changed or withdrawn record hides the card. There is no automatic generation, new provider or new permission in this pilot.

## 7. Major later releases

- PR #52, 1670f0b8e2ad2bd6f02cad0637447a0cd464f5d3: V5 migration 0022 and one combined checkbox.
- PR #53, a3c27875b31ad8068712adef9aa3408b3a440344: direct single-study follow-up planning.
- PR #54, db611a54ba3476045caf8a76bd82b1a7c9783142: daily Production API keep-alive.
- PR #55, 1e77a9f7fb3b352a980ea1680ec80ccac5a40735: comparison clarity and newest reviewed free reader model.
- PR #56, 908833986d96032a48220145de3cfc92bd4fa3b1: provider failure categories.
- PR #57, 3c3cce1289022a8e8955fbdb3378709d85ba902d: reader overload fallback and bilingual UI audit fixes.
- PR #58, 7f5b5a2abda63846a57534cab49f2d176c2c2108: Next.js/React security update and manual live reader workflow.
- PR #59, e00427d13fd5a2f3f26fe6c6ab9fb15a99998abb: not-research and unsupported-file failure codes.
- PR #60, dd7aa65541eeb44c666ce994d09c6a8aeb27f6ae: 50-second two-study deadline.
- PR #62, 50fb643e7dda6e091476d39489a6569dbd3f61fb: admin pilot scorecard.
- PR #63, d4e3d965ec: Nile-confluence hero artwork.
- PR #66, b916b587daa123ac676df6b8dc33d1330b8c2a36: V5 pilot kit and invitation refresh.
- PR #68, 70e60ccaf17e8be6eac621ea92090db3e2e02a83: DOCX pass-2 cover-page context.

The current Production branch head is the merge commit edab96af2d22e4ab1b991dcc4a4bd0d38715bbf3.

## 8. Open PRs requiring decisions

### PR #61: design-aware comparison

Open PR #61 adds deterministic research-design rows for aim, method, sample/setting, findings and stated limitations, using verbatim abstract sentences. It also changes the reader to answer study by study and then show cross-study relations.

### PR #65: two-study prepared-question comparison

PR #65 is stacked on PR #61. It limits comparison to exactly two studies, marks them Study A and Study B, replaces the free-text comparison box with up to five deterministic prepared questions, and keeps old three-study links safe by offering pair choices. Merge #61 first if this direction is approved. Do not merge both independently or duplicate the comparison implementation.

The founder should choose the comparison direction after reviewing both PRs and hosted checks.

### PR #64: restorable deletion

PR #64 adds soft deletion, a 30-day restore window and eventual hard deletion. It requires migration 0023. It is a destructive capability and must not be merged or migrated without explicit approval, a backup/rollback plan and a check against the V5 deletion wording.

### PR #67: insurer direction card

PR #67 adds a second curated card for k2yv2v9p69bn and needs editorial approval. It quotes the approved abstract, labels the follow-up as an inference, and must not be treated as an originality or field-gap claim.

## 9. Pilot state

docs/pilot-kit.md and docs/pilot-invitations.md are ready but nothing has been sent.

The planned author, reader and supervisor tasks are free and voluntary. Do not collect paper files merely to meet a quota. Do not include private links in messages. Do not claim M2 complete until real sessions and findings have been reviewed. No external message is authorized by this handover.

## 10. Security and database rules

- Never commit secrets, keys, env files, private links or personal data.
- Never commit .claude/settings.local.json.
- Never put confirmation tokens in public pages, search, sitemap, analytics, exports or AI prompts.
- Never reopen the legacy anonymous upload or old submit_paper path.
- Keep RLS enabled and use intended RPCs.
- Never backdate or synthesize acceptance.
- Never rewrite or delete append-only AI history.
- Never run schema.sql on Production.
- Check publication eligibility on every access route, including files and exports.
- Use read-only transactions for Production inspection.
- If a connector times out or asks for confirmation, stop and verify state before retrying.
- Keep Test and Production separate.
- Revoke temporary Vercel preview bypasses after checks.

## 11. Testing and release discipline

Hosted CI covers lint, build, unit scripts, database suites and bilingual desktop/mobile browser suites. The project uses Next.js 16.5.1, React 19.3.1, Supabase JS 2.112.3, Mammoth and pdf-lib.

For every change:

1. Run relevant unit and database checks.
2. Run lint and Production build in hosted CI.
3. Run bilingual browser checks for UI/form work.
4. Verify the exact Vercel deployment commit and READY state.
5. For migrations, verify migration history and affected objects in the intended Supabase project.
6. Separate mock-provider tests from a real free-tier smoke test.
7. Report what was not tested.

Do not merge a green PR if it still introduces a migration, destructive action, consent change, model change or editorial content that needs founder approval.

## 12. Known limitations and deferred work

- Exact quote validation is not full semantic entailment.
- Three-case live reader validation is a smoke check, not a reliability rate.
- Multi-study quality still needs supervisor review.
- Articles remain unpublished drafts until editorial approval.
- Reader/article processing is limited to public title and abstracts.
- The catalogue is small and UofK-focused.
- Smart citation notifications that discover where a citation was used are not implemented. Citation export and activity metrics are not verified citation evidence.
- Similarity/copying detection is not implemented and must not be marketed as an originality certificate.
- Question discovery is keyword discovery, not semantic retrieval or a gap detector.
- Directions are curated cards, not an autonomous idea engine.
- M2 sessions and findings are still outstanding.
- Other universities, identity pages, volunteer onboarding and a custom domain are separate scopes.
- PR #64 is not permission to delete current papers.

## 13. Recommended next sequence

1. Read this handover and CURRENT_STATUS.md.
2. Verify the current Production deployment and branch head.
3. Review PR #61 and #65 together, choose one comparison design and merge only in order after approval.
4. Hold PR #64 until deletion, migration 0023, retention and rollback are explicitly approved.
5. Review PR #67 editorially before merge.
6. Run reader-quality-live only as a smoke check and inspect its EVALUATION lines.
7. Take a read-only scorecard baseline when the founder wants it. Counts are not participant feedback.
8. Evaluate the question, comparison and follow-up journey with genuine public studies.
9. Grow directions only through source-linked reviewed cards.
10. Keep citation notification, similarity screening, full-document public AI reading and automatic literature synthesis as separately scoped future work.

## 14. Prompt template for future Claude work

“Read this handover, CLAUDE.md, AGENTS.md, CURRENT_STATUS.md and the relevant dated runbook section. Confirm the current branch head and deployed commit through GitHub and Vercel. Start read-only and state the evidenced root cause before editing. Make the smallest cloud-only change. Do not modify Production data, apply a migration, merge, deploy, rotate keys, contact users or add a provider without explicit approval. Run hosted tests, verify the exact deployment and report the commit, checks, remaining risks and any decision needed from me.”

For migrations: inspect schema/history, test in the Test Supabase project, give the exact PASS/STOP verification query, and wait for approval before Production.

For UI: keep EN/AR short and mobile-friendly while preserving server-side permission, publication and authorization gates.

For AI: use the existing Gemini free configuration and approved public scope. Keep deadlines, rate limits, exact evidence validation and failure categories. Distinguish mock tests from real provider checks.

## 15. Final warning

Do not redo Phase 3, recreate test papers, reactivate old agreements or rebuild the reader from scratch. The immediate work is Phase 4 adoption and evidence-grounded research connections, with open PRs that require reconciliation and founder decisions.
