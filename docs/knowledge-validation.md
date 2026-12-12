# Reader and article validation

The server validates provider output before returning an answer or saving an article draft. It requires an explicit boolean insufficient flag, an empty claim list when evidence is insufficient, and one to four sourced claims otherwise. Both article languages are validated independently.

Each abstract is normalized once per response using Unicode NFC and collapsed whitespace. Compatibility normalization is deliberately avoided: a quoted m² must not be accepted as m2. Every quote must occur in its named abstract. No extra provider request, dependency or persistent cache is introduced.

Quotation presence does not prove that a claim follows from it. Model instructions require supported meaning, and article publication still requires editorial review. Live Gemini smoke checks passed on 13 November 2026 (Khartoum): English methods/sample extraction, refusal of unsupported numerical effects, Arabic distinction between proposal and tested outcome, and one saved bilingual article draft. The draft was checked against the abstract and its Arabic business-ecosystem translation corrected. It remains unpublished. Automated regression tests use invented source text and simulated outputs; these checks do not establish general answer reliability.

Study comparison was released through PR #34 on 10 November 2026 (production merge 2cc0d10ec7f27d271b32b78e7b43ac91a46cd167). Phase 4 remains in progress.

## Manual live reader evaluation

`reader-quality-live` is a manual GitHub Actions workflow (Actions → reader-quality-live → Run workflow). It makes three real reader requests against the live site for one record with reader permission: an English methods/sample question, an Arabic question that must separate what the study proposes from what it tested, and an English question whose answer is not in the abstract and must be refused as insufficient. It also checks that an optional second record without reader permission stays unavailable, and that the reviewed research-direction quotations still match the live abstract. It has no schedule, sends no private data, uses no secrets and makes no submissions. Each run spends three free-tier reader requests from the site's normal AI limits.

The workflow checks structure only: status, the insufficient flag and that every quotation occurs verbatim in the abstract. Whether each claim is supported by its quotation is judged by reading the printed `EVALUATION` lines. The questions are written for record `frsp3vfhk6zq`; another record needs its own cases.

Run on 11 December 2026 (Khartoum) against production deployment `dpl_CM1EeYxccLzuEUG7tMeVKqkFVZPg` (commit `2af1e59`, reader model `gemini-4-hydrogen` with the overload fallback): all three cases returned within 3 to 4 seconds and passed. The methods answer gave the correct design and the 10/2/3 stakeholder split; the Arabic answer named the proposed Integrated Recovery Ecosystem and said the abstract does not report that it was applied or tested; the date question was refused as insufficient. The record without reader permission stayed unavailable. One run of three questions is a smoke check, not a reliability rate.
