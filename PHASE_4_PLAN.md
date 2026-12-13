# Phase 4: adoption, usability and research directions

Started 2026-10-18 after the founder authorized continuing beyond Phase 3. This is an implementation sequence, not a claim that these features already exist. Phase 3 publication is live. On 26 October the founder reclassified all submissions as tests and requested a complete reset; the catalogue was emptied at that time. A new genuine paper is now public; see the dated status below.

## M0: reconcile the launch and define the next work

This document and the dated status/runbook updates record the actual launch settings and next steps. No new application feature is included in M0.

## M1: make the live workflow clear and dependable

First remove stale admin wording that says there are no public pages. Explain the distinction between "Reviewed: keep private" and "Approve for publication" beside the decision control, and make an approval-to-private transition explicit before saving. Preserve server authorization, revision checks and all existing publication gates.

Show a public record link when eligible, and ensure the private confirmation/status experience helps an author reach that link after approval without ever exposing the private token. Inspect the current implementation first and change only missing behavior.

Acceptance: bilingual EN/AR; mobile and keyboard usable; reviewed/private stays unpublished; approved eligible records link correctly; withdrawing or making private removes public access. Verify in hosted CI and an isolated preview. Do not use a production-connected preview to submit fixtures.

M1 is released through PR #27 (merge `139ca803`), with passing hosted tests and a verified production deployment. It includes explicit publication decisions, removal confirmation and a private author status panel. No database migration was needed.

## Approved value-feature package: 2026-10-21

The founder approved this implementation order. It supersedes the earlier sequence below; optional recruitment is not a prerequisite.
1. Simplify admin review with progressive disclosure, preserve all server publication checks.
2. Apply the overview's navy/gold identity and Nile-confluence motif selectively to public editorial surfaces; improve mobile navigation and reading.
3. Intelligent reader in Arabic and English, grounded in identified source passages.
4. Bilingual accessible article drafts, explicitly reviewed before publication.
5. Later: question search, study comparisons and Explore research directions.

Separate optional permission for the intelligent reader and articles was approved on 2026-10-21. Existing agreement acceptances must remain unchanged. Current Version 4 explicitly excludes public AI summaries/translations, so the new uses require a new recorded opt-in before processing or publication. Do not silently infer permission from existing public status. This is an implementation requirement, not a blocker to usability improvements.

No provider change, paid service, required participant contact or invitation campaign is included. Continue cloud-only. Released on 24 October through PR #29. The reader uses approved abstracts only; full-document reading and cross-study synthesis remain subsequent work. Live provider output awaits the first rights-holder opt-in.

## M2: validate the service with a small genuine collection

Founder-led outreach to a small UofK cohort. An initial target of 10-20 permission-reviewed records is a planning target, not a launch requirement or a promise. Track confirmed submissions, approved records, missing-data reasons, review backlog and founder/volunteer time. Do not treat volunteer time as a cash expense or platform activity as academic citations.

Ask users to complete three tasks: submit and confirm a paper, find a relevant record, obtain a citation/document. Record friction before expanding features. External invitations or messages need explicit authorization; no campaign is sent by this plan. Participation remains free.

M2 preparation (2026-10-20): [pilot kit](docs/pilot-kit.md) and [EN/AR invitation drafts](docs/pilot-invitations.md) are ready. No recruitment or participant testing has occurred. Complete the real sessions and review findings before marking M2 complete.

## M3: Explore research directions, a bounded pilot

Start with a source-grounded evidence-card prototype using eligible public metadata and abstracts only. Do not send private deposits or full texts to another provider under existing permissions. Public accessibility alone does not authorize arbitrary reuse or AI processing.

Each card contains:
- A possible question and the exact qualification: "A possible research direction based on the sources reviewed."
- Named linked sources and the actual passages supporting the suggestion.
- Separate fields for a limitation explicitly stated in a source and an inferred opportunity.
- Context date, feasible methods/data needs, constraints and questions for a supervisor.
- The number and scope of sources reviewed; no exhaustive novelty or originality claim.

With one record, the prototype must say its evidence is narrow and must not imply a literature-wide gap. Use human-curated cards before introducing automated generation. Any provider integration needs a separate review of current licensing, terms, cost and data scope. No extra provider or paid tier is approved by this plan.

Acceptance: every factual claim can be traced to a source; missing evidence stays missing; no invented quotations or findings; academic judgment remains with student/supervisor; administrator approves cards before publication.

## Deferred

Citation notifications require verified citation evidence, recipient verification and preferences. Similarity screening requires its own authorization and human review; it is not an originality certificate. Other institutions, researcher identity pages, volunteer onboarding and custom-domain migration remain separate scoped work.

## Reference repositories

Official sources checked 2026-10-18:
- Sudan University of Science and Technology: https://repository.sustech.edu/ . Closest local comparator for graduation projects, theses and collections.
- University of Pretoria UPSpace: https://repository.up.ac.za/ . Study departmental collections and browsing by author, supervisor and subject.
- MIT Open Scholarship: https://dspace.mit.edu/home . Study research collections and permanent records. MIT thesis access guide: https://libguides.mit.edu/diss .

These validate the repository model, not demand for SARP specifically. Sudan already has repositories. SARP should demonstrate easier bilingual submission/discovery and useful connections between research. Do not copy institutional branding or import their documents without checking rights.

## Cumulative research requirement: 24 October 2026

The founder reaffirmed cumulative science as a central benefit: make scattered findings understandable and reusable as foundations for subsequent research. M3 should connect studies through source-linked evidence summaries, not merely suggest attractive titles.

For the later cross-study pilot, include the research question, method, population/context, findings and limitations where the permitted sources actually contain them. Show supporting and conflicting evidence, distinguish replication from extension, and label missing information. Each suggestion must identify which earlier result or limitation it builds upon. An abstract-only source must be labeled as such; never infer a missing method or limitation. Track evidence coverage and useful, supervisor-reviewed follow-on questions rather than treating AI output volume as scientific progress. The current single-paper abstract reader is groundwork, not a completed evidence-synthesis engine.


## M3 curated foundation, 26 October 2026

The source-linked bilingual evidence-card pilot is implemented at /research/directions with an empty reviewed-content registry. It rechecks publication eligibility and reviewed source hashes per request. No automatic generation, field-wide gap claim, new permission or provider cost is introduced. See docs/research-directions.md. Publishing useful cards awaits eligible research and editorial review; broader question search, comparison and AI-assisted synthesis remain future work.

## Next increment: public study comparison

Compare two or three eligible public studies side by side using approved metadata and abstracts. The comparison is descriptive, with source links and questions for a supervisor; no AI calls, inferred findings, quality ranking or gap claims. Public eligibility is checked on every request, and a missing or withdrawn source hides the comparison. Automated cross-study synthesis remains future work.

## Progress: 13 November 2026

Phases 1-3 are complete. Phase 4 comparison is released (PR #34), the admin actions are simplified (PR #36), and real Gemini reader and article generation have passed initial smoke checks (PR #38). The article remains an editorial draft. Article writing now uses a grounded hook, supported conclusion, original-research link and a separate platform submission invitation. The first M3 direction card is prepared from one public abstract, with a possible follow-up study and explicit coverage limits. Release is established by the current PR checks and deployment, not this preparation entry.

Next bounded work: improve question-based discovery over approved public titles and abstracts, with visible matched passages and ordinary keyword-search fallback. Do not introduce unreviewed cross-study claims or extend AI processing scope. Multi-study synthesis should follow a larger eligible collection; citation notification still needs verified citation evidence.

## Question-focused comparison: 16 November 2026

Question discovery now offers selection of two or three returned studies and carries the question into comparison. Comparison shows verbatim matching passages in both source languages, preserves the full abstracts and source links, and lets the reader refine the question or return to search. Missing passages are explicit. This is a reading aid, not automated synthesis or an agreement/conflict classifier. Existing publication checks run before any passages are returned; an unavailable source still hides the entire comparison.

No new provider request, permission, database migration or dependency. Hosted unit and bilingual browser tests cover the question-to-selection-to-comparison flow. Release status is established by PR checks and the exact production deployment.

Next: evaluate source-grounded cross-study synthesis with explicit coverage, citation and permission checks. The present comparison makes no generated claims. Growing the genuine collection and publishing the reviewed article remain parallel editorial work, not grounds to create synthetic production papers.

## Multi-study reader pilot: 16 November 2026

The comparison page adds an on-demand reader for two or three public studies. Every study must pass the existing knowledge_source publication and optional-permission checks. The server sends only approved titles and abstracts, labeled S1-S3, and the reader's question. Each answer is limited to four claims, with exact quotations tied to the correct study and source language. Comparison claims require at least two distinct studies; the answer must cite at least two studies overall or report insufficient evidence. Coverage is displayed explicitly.

One Gemini request uses the existing reader model/profile and shared client/global AI limits. There is no automatic retry, persistence, article publication, external search, full-text processing or schema change. Before releasing the answer, all source hashes and permissions are checked again. A changed, withdrawn or inaccessible source suppresses the whole answer. Exact-quote checks do not prove semantic entailment; the interface requires readers to inspect the evidence. This is not a systematic review, quality ranking or research-gap engine.

Browser waits are bounded and cancelled on selection, question or language changes. Hosted tests use synthetic sources and provider responses. Real multi-study provider quality remains unverified until at least two genuine eligible studies are available. Do not create production fixtures or republish withdrawn records for validation. PR checks and the exact production deployment establish release status.


## Guided follow-up planning: 17 November 2026

Phase 4 M3 now includes a compact planning section on study comparison. Students record a proposed question, replication/extension/new-context approach, the source finding or limitation to build on, and feasibility needs. A downloadable text plan combines the existing source-linked reading brief with a clearly separate student-proposals section. Empty fields stay unspecified; the platform does not infer gaps, methods or findings.

Notes exist only in component memory. They are not sent to the server or Gemini, placed in URLs, stored in browser storage or saved by the platform. The interface warns users to download before leaving or changing the comparison, and ordinary page departure warns while a draft exists. Each download rechecks all public sources through the existing reading-brief endpoint; missing sources prevent export and leave notes intact. Requests have a 20-second deadline and are cancelled on unmount. Source eligibility after downloading cannot be guaranteed; the brief carries its existing timestamp and source links.

Hosted unit and bilingual desktop/mobile browser tests cover separate attribution, source withdrawal, retry, retained notes, downloadable content and no note transmission/storage. No migration, new provider, permission expansion or automatic research claim. Real multi-study Gemini evaluation remains pending enough genuinely eligible sources; Phase 4 is not marked complete.


Next: evaluate the question-to-comparison-to-plan journey with genuine research and supervisor feedback. Multi-study provider quality, broader evidence coverage and article publication remain separate checks. Do not mark these complete based on synthetic browser tests.


## Single-study follow-up planning: 19 November 2026

Students can open Plan a follow-up study directly on a public paper, without selecting an unrelated second paper. The same compact bilingual planner keeps proposals in browser memory and exports a source-linked plan. One-study exports include the approved abstracts verbatim, a visible one-source limitation and tailored supervisor questions. Comparisons still require two or three studies.

Every export rechecks publication eligibility; a missing, withdrawn or mismatched source suppresses the file. The ordinary planner makes no AI call and does not require reader permission. It does not grant permission or infer a research gap. No schema, provider or cost change.

Hosted checks cover single-source English/Arabic exports, missing abstracts, unavailable or mismatched records, retained notes on failed download, and desktop/mobile interaction. Real supervisor feedback and multi-study Gemini quality remain pending genuine eligible sources. See PR checks and exact deployment for release status.


## Progress: 12 December 2026

Released since 19 November: a daily keep-alive for the free-plan production database (PR #54); comparison clarity and the newest free reader model, `gemini-4-hydrogen` (PR #55), with failure logging (PR #56) and an overload fallback to the extraction model (PR #57); a 50-second deadline for two-study comparison (PR #60); Next.js 16.5.1 for critical security advisories plus a manual live reader check (PR #58); recorded reasons for not-research and unsupported-file rejections (PR #59); an administrator Pilot scorecard for the M2 weekly counts (PR #62); and the redrawn Nile confluence art (PR #63).

A second genuine V5 record with reader permission made the first real two-study AI comparison possible; the earlier "second grant" blocker is resolved. Supervisor review of answer quality is still pending.

In progress: comparison limited to two studies with prepared questions both abstracts can answer (PRs #61, #65), and administrator deletion of submissions (PR #64, which needs migration 0023 applied by the founder before merging).

M2 remains open. The pilot kit and invitations were refreshed for V5 consent and the current features; recruitment and sessions are the founder's step. M2 is complete only after real sessions and a findings review.

