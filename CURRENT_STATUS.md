# CURRENT_STATUS.md

## Review one study after another (2 January 2027)

A submission's review page now links to the next one waiting for a decision (confirmed by its sender, not yet decided) and shows how many wait. When another one is waiting, **Approve and next** approves and opens it; the screen that opens names what was approved, with **Tell the sender** and **View page**. **Approve** still stays on the study. The page also stays when the approval did not make the study public (an embargo, for example), so the reason is read, and when the answer to the approval was lost. The buttons on the screen that opens wait 0.7 seconds, so a double tap cannot approve the next study as well. No migration, dependency or new endpoint: the list is the existing queue request filtered to pending, confirmed submissions.

Checked with synthetic data in the admin browser suite (English at 1280px, Arabic at 360px) and for overflow and accessibility from 320px to 2560px. Not tried against the live review queue.

## Several theses in a row (2 January 2027, waiting for the founder)

Someone depositing more than one work had to type their details again each time. The thank-you screen (and "Start a new submission" after a wrong or password-protected file) now offers to submit another, and the form starts with name, email, WhatsApp, role, sharing and reading choices filled in. File, authors and the agreement box start empty. The details stay in that tab for four hours and only that link uses them. No server, database or permission change. Checked with unit tests and a hosted browser test in both languages; not tried by a real depositor.

## Confirm screen on small phones (2 January 2027)

The phone keyboard's Go or Enter key, pressed in an author name or any one-line
box, confirmed the whole record, and so did Enter on a tick box with a computer
keyboard. Enter now only closes the box; only the Confirm button confirms. Long
names wrap instead of being cut off, the abstract editor grows to show all of the text and
keeps its paragraphs, a failed check or the "needs your attention" notice leads
to the field, and a field with two readings no longer says it was not found. On
phones the author rows are shorter and the header scrolls away on this page.
Checked in a headless phone-sized browser with synthetic records, not on a real
phone. No migration, consent, provider or cost change.

## Arabic faculty names (PR 137, live 2 January)

The 21 University of Khartoum units now have Arabic names, confirmed by the founder on 2 January. A thesis that states its faculty in Arabic is then matched to it, and Arabic pages show the Arabic name. Applied to production on 2 January with the founder's approval: 21 of 21 units have an Arabic name.

## Research files up to 50 MB (open PR, needs migration 0027)

## Uploads carry on after a dropped connection (PR 136, live 2 January)

Files over 6 MB now go to Storage in 6 MB pieces through its signed resumable endpoint, with the same upload token as before. When the connection drops the form says so, waits, and carries on from what arrived; after about two minutes without headway it gives up, and pressing submit again resumes the same upload. Smaller files still go in one request. No migration, permission or dependency.

Checked against a stand-in Storage server (unit and browser tests). On the test project only the endpoint's existence, its browser permissions and its refusal of a bad token were checked: **no real file has gone through it**, so try one large upload after release. A reload or a closed page still starts over. The 30-minute window to finish a submission is unchanged, so a very slow upload of a large file can still expire.

## Research files up to 50 MB (PR 134, live 2 January)

Large scanned theses were refused at 20 MB. The form, the intent and finalize checks, the admin redacted copy and the bucket now allow 50 MB, which is the most the Supabase free plan stores in one file and the most Gemini reads in one PDF. Vercel is not in the upload path (the browser uploads straight to Storage).

`0027_larger_files.sql` was applied to production on 2 January 2027 with the founder's approval, then merged. Checked live: bucket, checks, function body and grants, and the limit the form receives.

Checked with synthetic 29 MB and 50 MB scans: the reading step sends a 2 to 5 MB slice; for files whose pages share one image list the slice is the whole file, and peak memory stayed near 350 MB of the function's 2 GB. No real scanned thesis has been tried.

Known limits: the free plan holds 1 GB of files in total (18 MB used on 2 January) and 5 GB of downloads a month. An upload has 30 minutes to finish, so 50 MB needs about 240 kbit/s. Resumable uploads are the next step.

## Arabic theses are cited in Arabic (1 January 2027)

A record with an Arabic title and no English one now has an Arabic citation:
names joined with و, رسالة ماجستير or رسالة دكتوراه instead of "thesis", د.ت
for no year, and the institution's recorded Arabic name. RIS and BibTeX use the
same words, and an Arabic degree now gives the masters or PhD entry type. Other
records are cited as before. The founder approved the wording from a picture.
Known gap: the university's faculties have no Arabic names on record. No
migration, consent, provider or cost change.

## Arabic Word theses: labels found as people type them (1 January 2027)

In Word files, a heading such as "المســتخلص" (stretched with tatweel), one
with vowel marks, "مستخلص الرسالة", or "اشراف" without its hamza was not
recognised, so a late abstract or the supervisor could be missed. All are
recognised now, and authors listed under "إعداد" are looked for there first.
The document's text is sent unchanged, with the same number of provider calls.
PDF reading is not affected. Checked with synthetic text only, not with a real
thesis. An Arabic-only thesis was also confirmed on a 360px screen with the
database answers stubbed: no change needed. No migration or consent change.

## Nightly encrypted backup: written, not running yet (1 January 2027)

The database plan takes no backups. `scripts/backup/` saves the database and
the uploaded files, encrypted, into a separate private repository. **Nothing is
backed up until the founder finishes the setup in `docs/backups.md`.** The
database dump has not been run against a real project, and a restore has not
been rehearsed. No migration, site change or new cost.

## 2027-01-01: Article identity and reader feedback (open PR)

The founder asked for one writing and design identity for the research articles, and for
reader statistics that improve them, and chose the "photo page" design from three options as a first version.
Articles are now drafted in named sections with one key figure and a closing line, shown
under a credited photograph picked by subject, and share with their own headline. Readers
can say whether an article was clear. `/admin/insights` turns the totals into advice,
judging nothing before 30 readers. Method: `docs/article-identity.md`.

Not yet live. Migration 0026 (`article_stats`) is needed for the counts and needs the
founder's approval to apply. The one published article keeps its old text, in the new
layout, until it is regenerated, reviewed and published again. No consent wording,
provider or cost change.

## 2027-01-01: Link previews use the two Niles

The founder found that the bookshelf on the home link made it look like a history
blog, and that the navy card of stacked English and Arabic lines looked generic.
Of three designs the founder chose "The two rivers". The home, submission and
library links, and every page without a picture of its own, share one picture:
the White and Blue Niles meeting on navy, with the platform's English name small
in the lower left. A study whose subject has no photograph (none of the four
public studies today) gets a navy band with the name and the two rivers, then its
type, year, institution, title and authors. Study links with a subject photograph
look as before. The unused photographs and the separate submission and library
pictures are removed, and their old addresses redirect to the current picture.
The cards were drawn and checked locally in English and Arabic, including long and
all-capitals titles, but not yet in WhatsApp itself. No migration, consent
wording, provider or cost change.

## "Why submit" moves as you scroll: 1 January 2027

The founder found the home page's "Why submit" section too wordy and asked for it
to move with scrolling. Each of the four reasons now has one line of text and a
small picture of the feature: a search result, a citation built by the download
code, the publication setting, and the read-and-confirm step, all labelled
"Example". Where the tabs and a picture fit on the screen they stay in view while
the page scrolls past, one reason at a time, with no timer. With reduced motion,
on short screens, with very large text or without scripts, they are tap-only tabs
(a plain list without scripts). The stylesheet holds the section before scripts
run, so a reload lands where the reader was. Checked in Chromium only, not on a
real phone or with a screen reader.

Later on 1 January the founder asked for the scroll-through to play only once, so
that scrolling back up is not slowed. It ends when the reader passes the section
or turns back after the first reason: the section then takes only its own height,
opens on the first reason and changes on tap, without moving what is on screen.
A session cookie (`sarp_why`, holding nothing personal) keeps that across pages
and reloads. The first pass is about two screens longer to scroll.
The permission sentence for "Ask this study" and reviewed articles stays, with
its detail on tap. The founder approved it for the live site. No migration,
consent text, provider or cost change.

## 2027-01-01: "Ask this study" cites numbered sentences too

The founder approved giving "Ask this study" the same change as Compare. Each
abstract now goes to the model as numbered sentences and the model answers with
numbers, so the quotation under each point is the abstract's own sentence and
cannot fail on a copying difference. Each point cites one sentence. Article
drafts, which an administrator reviews before publishing, still quote. No
migration, consent wording, provider or cost change. After release, ask a few
questions on the live site.

## 2027-01-01: a better message to the sender, and an email button that works

Reported by the founder from the admin review of a published study: "Send by
email" did nothing. It was a `mailto:` link, which does nothing on a computer
with no mail program set up (the usual case for someone who reads Gmail in the
browser; not confirmed on that machine). On a computer the card now has "Send
with Gmail", which opens Gmail's compose page filled in, and "Other mail app";
a message too long for a mail link is copied to paste instead. A phone keeps one
button that opens its mail app. The "we could not read your file" email button
uses the same links.

The message itself was rewritten in English and Arabic: it greets the sender,
says the study has its own page, what it now does for the next researcher, and
what to do next (team, supervisor, family, deposit record, a friend with a
thesis). It adapts to thesis or paper, one author or a team, and someone who
sent another person's work. The Arabic avoids gendered verbs. No migration,
permission, provider or cost change. Gmail's compose link could not be opened
signed in from here; check it once after merge.

## 2027-01-01: Compare's explanation cites numbered sentences

The entry below was released the same day, and "Explain" on "Who or what did
each study examine, and where?" for `4mjckvh4ppkp` and `k2yv2v9p69bn` still
failed live, now as `no_support` with `detail: quote_not_found`. The model did
not copy the sentences word for word. The likely reason is that it corrects the
grammar of one of those abstracts as it copies. Compare now sends each abstract
as numbered sentences and the model answers with numbers, so the page shows the
abstract's own sentence. A number the abstract does not have is still rejected.
"Ask this study" is unchanged and still checks copied quotations. No migration,
consent wording, provider or cost change. After release, ask that comparison
again.

## The submit page's footer no longer jumps: 1 January 2027

While the agreement terms load, the submit page now keeps one screen of height
under the loading message, so the footer waits below the screen instead of
moving when the form arrives. Layout shift on a normal load was as much as 0.33
on the live site and is 0 in a local build, measured at six screen sizes in
English and Arabic. If the terms cannot be loaded, the error screen is as
before, with the contact details in view; the footer then moves back into view
with a bigger shift than before. `scripts/browser-upload.cjs` checks that the
footer stays below the screen while loading. No migration, consent wording,
provider or cost change.

## 2027-01-01: Compare quotes the right sentences, and says why an explanation is missing

A check of "Ask this study" and Compare on the four public studies (31 December,
live) found Ask accurate in English and Arabic on the three studies that allow
it, in 0.3 to 4 seconds. Compare had two faults:

- The quoted rows are picked by wording. For one study "What did each study
  find?" showed two method sentences and left out its results, and "Who or what
  did each study examine?" left out its 250 investors. For another, the finding
  that the changes were not statistically significant was missing. Finding and
  sample sentences are now ranked instead of taken in order.
- "Explain" on one question for one pair failed three times out of three
  (`invalid_evidence`) and the page called the service unavailable. A quotation
  now still matches when the model retypes an apostrophe, a dash, the first
  capital or a closing stop, and the abstract's own characters are shown. A
  "how they relate" note that cannot be verified is left out instead of failing
  both answers (deliberate change; its tests were updated). A rejected reply now
  says so, and the log names the check that failed.

The model is also told to copy quotations exactly. The cause of the live failure
could not be seen, because replies are not logged: after release, ask Compare
"Who or what did each study examine, and where?" for `4mjckvh4ppkp` and
`k2yv2v9p69bn` once. No migration, consent wording, provider or cost change.

## Opening a study is one smooth step: 1 January 2027

The founder reported from a phone that tapping a research card looked like a glitch. After the tap nothing moved while the study page was fetched, then the page went blank around the card's title, which stretched into the study's heading and overlapped it. Arabic pages also went blank during navigation. The old page now fades out, the study fades up under a steady header, and a pressed card shows it was pressed. The home page's three studies are fetched once on screen; catalogue studies are fetched when touched, pointed at or focused. A fetched page is reused for at most 60 seconds (`experimental.staleTimes`), so a withdrawn study cannot linger. With reduced motion, or in a browser without view transitions, pages swap at once. The founder chose not to add a picture to study pages. No migration, permission, provider or dependency change.

Two traps for later work (`app/globals.css`): React shrinks the `::view-transition` overlay to nothing, which in right-to-left pages draws every snapshot off screen; and CSS Modules rename `view-transition-name` values, so the header's name is set inline. The browser's back button does not animate. Checked in Chromium only.

## 2026-12-31: the submit form appears sooner on slow connections

The submit page downloads about 50 KB less before the form can appear, and it
asks for the agreement while its scripts are still arriving. On a throttled
slow-3G phone profile the form appeared after 7.6 s instead of 9.0 s, and on
slow 4G after 2.6 s instead of 3.1 s. These are local measurements with a
stand-in database, not production figures. The form looks the same.

The upload now uses the Supabase storage client on its own
(`lib/submission/uploadStorage.mjs`), and `scripts/test-submit-loading.js`
checks that it sends the same request as the full client did. Nothing is
fetched at the moment of upload. The confirmation page now fetches the rest of
the client when it opens (about 50 KB there, so the whole journey downloads the
same total). `@supabase/storage-js` is listed in package.json at the version
already installed. No migration, consent wording, provider or cost change.

## Shared links read as academic records: 31 December 2026

The founder sent a WhatsApp screenshot of the home link and asked for better previews, then, after seeing a first version, for plain scholarly wording, real openly licensed photographs and no generic design, then for pictures closer to their subjects, and then for Sudan and scientific research with no generic stock pictures. Every preview is now a real photograph of Sudan or of research that fits the subject (a research office and laboratory in Khartoum about 1920, the Bank of Sudan on a banknote, Merowe Dam, Khartoum at night from orbit, Port Sudan harbour, a brickworks on Tuti Island and so on; old bound books and a card catalogue for the home and library pages), from Wikimedia Commons or NASA, with its caption, author and licence over white (`docs/card-art.md`), set in STIX Two, Noto Naskh Arabic and Source Sans 3. The home, submission and library pages have their own picture (`public/share/*.jpg`, `scripts/share-art/render.cjs`) with a title in Arabic and English that says what the page is; no slogans. A study's card shows type, year, institution, title, authors and whether the full text is available, with a photograph chosen by subject (`lib/public/sharePhotos.js`); it is served as JPEG at `/research/<id>/share.jpg` (the old `.png` address redirects), using `sharp`, already installed with Next.js and now a declared dependency. Titles and text under the pictures are short enough for WhatsApp, and the share and invitation messages use the wording of a call for papers. Arabic on study cards now draws correctly: numbers keep their order in Arabic and Western digits (before, "٢٠٢٥" was drawn backwards), and Arabic names inside an English card are joined and read right to left. No migration, permission, environment, provider or cost change. A service that already holds an old preview may keep it for a while.

## 2026-12-31: the year range on the home page stays on one line

On phones the "years covered" figure broke after the dash once the range
spanned two different years. It is now set on one line, left to right in both
languages, slightly smaller than the single figures. Display only.

## Volunteer confidentiality Version 1: 31 December 2026

The founder approved a new, shorter wording of the volunteer confidentiality
commitment in English and Arabic. It adds rules on artificial intelligence and
translation tools, conflicts of interest, passwords and contact with authors.
The volunteer screen now shows it as formatted text; before, it printed the
raw file, including a "Draft, not in effect" line. Draft 1 is unchanged.
Migration 0025 adds the new version as an inactive row. It is **not applied**
and the commitment is **not switched on**, which is a separate decision.

## 2026-12-31: CC0 for catalogue details, and visitor counts

Founder decisions, both approved to go live. The catalogue details (titles,
authors, years, degrees, departments, institutions, links) are released under
CC0 on /research/data; abstracts and documents are not. Vercel Web Analytics is
enabled and loads in production only, never on /confirm or /admin, with query
strings dropped (`lib/public/visits.js`). About says so in both languages.

## Admin actions answer where you press: 31 December 2026

Reported by the founder from a phone: pressing Approve seemed to do nothing. The
approval had saved, but the only sign was a small line under the buttons, and
new content pushed those buttons off screen. The pressed button now shows that
it is saving, the status above it changes in place, and a short message
confirms it. When no proper answer comes back from a decision, the record is
read again before anything is claimed. Declining or archiving a public study,
making an institution not eligible and removing a public article ask first. An
archived study can be reopened (no button did that before), a refused approval
says what is missing, and volunteers can open the details and reach the
recommendation form. The review list reappears at once when you go back to it.
Two labels changed: "Edit" is now "Show details", and the status "Withdrawn"
reads "Archived". The founder approved opening the PR from before and after
pictures. No migration, permission, provider or cost change.

## 2026-12-30: library search covers more of each record

PR 114 is merged and migration 0024 is applied to production (founder approval,
22:05 UTC). Search now also matches university, school or department,
supervisor, degree and year, checked on the live database.

The same day, one published abstract that held only its first paragraph (the
file breaks the page after it) was replaced with the file's full text, with the
founder's approval, and re-approved in Admin. The extraction instructions now
ask for every paragraph across page breaks; not yet tried against the live model.

## About says who runs the platform today: 30 December 2026

The founder confirmed that nobody else works on the platform yet; volunteers are part of the operating plan. About said it is run "by its founder and volunteers". It now says it is run by its founder and that volunteers are part of the plan, in English and Arabic. It invites no one and changes no volunteer role or onboarding.

## Study page: the links under the article: 29 December 2026 (PR 109)

Reported by the founder from a phone. "Read the original research", under a study's plain-language article, linked to the page it sat on, so tapping it did nothing. It now opens the published file (PDF inline, Word as a download) and is left out when a study has no public file. The "View the source abstract" line under the article is replaced by an "Explained | Original abstract" switch at the top, and each "Ask this study" answer shows its supporting sentence from a small quote mark instead of a line of text under every point. The founder approved opening the PR from before and after pictures. No migration, permission, provider or cost change.

## Say what is public today, and the search basics: 29 December 2026 (PR 108)

Requested by the founder (the copy and SEO mission; audit first, then "Yes, build both"). The home, About, departments, library, confirmation and footer wording now says what is public today (University of Khartoum first, independent platform), drops "permanent page" (the submission agreement does not promise it), and says submitting includes the "Ask this study" and reviewed articles permission. Year and abstract show "Needed before publication" while empty. Each page has its own tab title, the home page has a canonical address and `WebSite` data, `/` and `/submit` are in the sitemap, and filtered library views no longer canonical to `/research`. Fixed on the way: switching to Arabic left About, For departments and the data page in English. The versioned agreement and notices are unchanged. The founder then asked for "AI" to be avoided: it is dropped where a sentence does not need it and written as "artificial intelligence" where it does, including the consent checkbox labels (same meaning). The English agreement documents still say "AI"; changing them needs a new agreement version. Arabic still has no address of its own, so search engines read English only. No migration, permission, environment or provider change. After merge, the call-for-research flyer PDF needs reprinting.

## Comments and tracked changes are flagged before full text is published: 29 December 2026 (merged 29 December, PR 105)

A full-text file is published exactly as sent, so a supervisor's comments or tracked changes would go public with it unnoticed. When a submission allows full text, the Admin review now reads the original file and warns with a count of Word comments, tracked changes or PDF notes. Only counts leave the server, the read is logged as a file access, and a file that cannot be checked is reported as such, never as clean. It warns; it does not block approval or change the file. The three public files on 28 December had none. No migration.

## Arabic abstracts in Word theses: 27 December 2026 (merged 28 December, PR 104)

Found by reading what the first pass is sent. For a Word file it was the first 6,000 characters. A bilingual thesis often puts one abstract after a dedication, acknowledgements and the other abstract, past that point, and because one language is enough the second pass never looked for the other. The section under an abstract heading (المستخلص, الملخص, Abstract) in the first 30,000 characters is now added to the first pass. No extra provider call and no prompt change. No production record is known to have lost an abstract this way: the two public theses have no Arabic abstract.

## Telling the sender their study is public: 27 December 2026 (merged 28 December, PR 103)

Once a study's page is public, its Admin review shows "Tell the sender it is published": a ready message in Arabic or English to open in WhatsApp or mail, or to copy. It names the study, links the public page and invites them to pass the submission page to others. The platform sends nothing; the administrator does, from their own apps. The private confirmation link is never part of it. No migration and no new setting.

## One retry when Google is busy: 26 December 2026 (merged 27 December, PR 102)

On 26 December the founder approved setting `GEMINI_READER_MODEL` to `gemini-3.5-flash-lite` in Production (previous value `gemini-4-hydrogen`, which stopped answering on 25 December). Live answers fell to about 3 seconds. With the reader model equal to `GEMINI_MODEL` there is no second model, and one of the first four questions got Google's overload reply. An overloaded model with no distinct fallback is now tried once more after 1.5 seconds, still at most two requests. A used-up quota is not retried. No migration, permission, environment or cost change. To undo the model change, restore the previous value and redeploy.

## Library cards say which studies answer questions: 26 December 2026 (merged 27 December, PR 101)

Requested by the founder, from the wish that readers find "Ask this study" easily. A card in the library now carries an "Ask this study" link to the study's question panel, only where the same permission check as the ask route passes (one call per listed study, at most 20 a page). The founder approved opening the PR from pictures. No migration, permission, provider or cost change.

On 26 December the founder also approved setting `GEMINI_READER_MODEL` to `gemini-3.5-flash-lite` in Production (previous value `gemini-4-hydrogen`, which stopped answering on 25 December). Reader questions and comparisons have no second model while it equals `GEMINI_MODEL`. To undo, restore the previous value and redeploy.

## Ask this study: answers when the first model hangs: 25 December 2026 (merged 25 December, PR 100)

Found by asking the suggested questions on the live site after PR 99: six of eight requests failed after 25 seconds. The logs show `gemini-4-hydrogen` not answering at all; the fallback only covered an explicit overload reply. A reader's question now goes to the backup model (`GEMINI_MODEL`, already approved and in use for extraction) when the first gives nothing in 10 seconds, and a comparison after 20. Still at most two requests, same provider and data terms. The answers to the four suggested questions also move from one server's memory to Next's data cache, shared by all instances and kept for 7 days, so one good answer serves later readers without spending the free daily allowance. The key holds the abstract's hash and the permission check still runs first; a failed attempt stores nothing and typed questions are never stored. A withdrawn or deleted study's cached answer is never served, though it can remain in the cache until Vercel evicts it. No migration, permission, environment or cost change. Not verified against Google until deployed.

## Ask this study: easier to find and use: 25 December 2026 (merged 25 December, PR 99)

Requested by the founder for the study-page question box. A button under the title now jumps to it, and the panel sits straight after the abstracts instead of below the details and share block. It offers four suggested questions that are asked with one tap, takes a typed question with Enter to send, shows what it is doing while it waits, and says which of the failures happened (your daily limit, the site's daily limit, busy, no quotation to back an answer, timeout) with a retry where one can help. The server renders the panel only for studies whose permission check passes. Answers to the four suggested questions are kept in server memory for up to 24 hours, keyed to the abstract's hash and checked against permission before every use, so repeats spend none of the free daily allowance; typed questions are never kept. The Google data notice is shorter and states the same facts; the founder approved the wording from pictures. Anchor links on the study page now stop below the sticky header. No migration, permission, provider or cost change.

## Admin screens on a phone, and files we could not read: 25 December 2026 (merged 25 December, PR 98)

The confirmation page tells the sender of an unread file that we will follow up by email, but the queue showed nothing different for it. Such submissions are now labelled "File could not be read", and the review screen says why with a button that opens an email to the sender (administrators only; volunteers never receive contact details). Password-protected files, files classed as not research and submissions whose sender moved to hand entry are not labelled. The flag is computed by the server after the database has decided which submissions the person may see, so there is no migration. On phones the queue filters fold behind a "Filters" button, and an unconfirmed submission is no longer headed "as confirmed by the submitter". No migration, permission, provider or cost change.

## Word-file reader updated: 24 December 2026 (merged 25 December, PR 95)

`mammoth` goes from 1.12.2 to 1.13.1 to clear a high-severity advisory (GHSA-fp33-4hh4-xjj5, a crafted style map can stall the parser). The platform calls only `extractRawText`, which does not parse style maps, so the flaw was not reachable here. Output was identical on two generated documents; on a third, the new version also reads text moved under tracked changes and text inside custom XML blocks. Not yet tried on a real thesis file. No migration, permission, provider or cost change.

## Confirm page on a phone: 25 December 2026 (merged 25 December, PR 96)

From a phone walk through submit and confirm at 360px in English and Arabic. Author names were cut off, the move and remove controls were 28 to 36px, and a tap on remove deleted a name with no way back. On narrow screens the name now has the whole line with 44px controls under it, and a removed name can be undone. The private link has a "Copy private link" button before and after confirming; it writes to the clipboard only. Candidate values that arrive as plain strings no longer show "undefined". The founder approved opening the PR from pictures. No migration, permission, provider or cost change.

## Follow-up study planner removed: 25 December 2026 (merged 25 December, PR 97)

Requested by the founder: the planner asked for effort and handed the reader back their own notes. Removed from the study page and the comparison page, with its text, its export code and its test. The reading brief download on the comparison page stays and now takes exactly two studies (the one-study form existed only for the planner). The pilot kit and invitations no longer mention it. No migration, permission, provider or cost change.

## Names keep the right comma, and the question example fits a phone: 24 December 2026 (merged 25 December, PR 94)

Found in a phone walk through the live public pages in English and Arabic (no horizontal overflow and no accessibility violations reported). On Arabic pages, lists of English author names were joined with the Arabic comma; the comma now follows the script of the names. The example inside the research question box was cut off at 390px and is shorter. No migration, permission, provider or cost change.

## Submit page: "Have ready" removed: 23 December 2026 (approved by the founder)

Requested by the founder. The "Have ready" panel is gone; the fields say it themselves, and the upload label now states the 20 MB limit. The reminder to check university rules for a thesis moved to the full-paper option. "What happens next" is one short strip of four steps (a list on phones), and the page introduction is now the one-line "Free, no account, a few minutes". No change to the form's fields, the agreement or the flow; no migration, dependency or provider.

## Confirmed authors can invite a colleague: 23 December 2026 (merged 23 December, PR 90)

After confirming, the thank-you screen now offers "Invite a colleague": WhatsApp, Telegram, Facebook, LinkedIn, the device's share sheet and Copy link. It shares only the submission page's address, never the private link, which a browser check verifies. No tracking, no migration, no new dependency.

## The submit page speaks before it loads: 23 December 2026 (merged 23 December, PR 89)

`/submit` used to show only "Loading the submission terms…" until scripts ran and the terms arrived. The title, introduction and "Before you start" list are now in the first HTML, and they stay in place when the form appears. The page also has its own title and summary, so a shared link says "Submit your research" instead of the site's name. Tested with browser checks in English and Arabic, with scripts off and with the terms held back. No migration, no new dependency.

## Pictures on the study cards, shorter "Before you start": 23 December 2026 (merged 23 December, PR 91)

Requested by the founder after seeing a preview. Each "Recently added" card now has a picture: a freely licensed photograph chosen for that study (Khartoum from the Nile, NASA's night view of Africa), or an original drawing for its subject (twelve, picked from title words in English or Arabic). All share one colour grade and the same two-stream edge, and a line under the cards says the pictures are not from the studies, with credits. Pictures from the study files were not used: they hold crests, tables and diagrams, and the agreement does not cover reusing them. The submit page's "Before you start" box is now two short panels; its permission and rights sentences are unchanged. Details: [`docs/card-art.md`](docs/card-art.md). No migration, data change, new dependency or provider. Seen live on 23 December in English and Arabic; the hairline it showed at the right edge of some pictures is closed by a small follow-up.

## Authors can share from their private page once published: 22 December 2026 (merged 23 December, PR 88)

When a record is public, the private preview page (`/confirm/[token]/preview`) now shows the share buttons and the deposit record link, and drops the "how it could appear" draft and the "not part of the public catalogue" line. This also fixes a gap: the deposit record link added on 15 December went into a panel (`PublicationStatus`) that no page used any more, so authors never saw it there; that component is removed. Shared links carry only the public address. Tested with handler checks and browser checks in English and Arabic. No migration.

## Unsaved corrections survive a reload on the confirmation page: 22 December 2026 (merged 23 December, PR 87)

Corrections typed on the private confirmation page and not yet confirmed are kept in that browser tab (`sessionStorage`), so a reload, or a phone closing the tab to save memory, brings them back with a notice and a way to discard them. Nothing is sent to the server, closing the tab erases them, and a draft is dropped if the stored record changed in between. The draft's key and contents do not repeat the private token. Tested with unit checks and browser checks in English and Arabic with synthetic data. No migration, no new dependency.

## Upload progress on the submission form: 22 December 2026 (merged 22 December, PR 86)

While a file uploads, the form now shows how much has been sent (percentage and megabytes), says to keep the page open, and asks before the page is closed. An upload that moves nothing for two minutes is given up with the usual "didn't upload" message, and pressing submit again reuses the same accepted submission. supabase-js still builds the storage request; only the transport changed (XMLHttpRequest, `lib/submission/uploadTransport.js`). Tested with unit checks and a browser check that sends a 12 MB file to a slow stand-in for Storage in English and Arabic. Not yet exercised against hosted Supabase Storage: after merging, one real submission should be watched. No migration, no new dependency.

## Interface redesign: 21 December 2026 (merged 22 December, PR 84)

Requested by the founder: a smoother, faster-feeling interface across every page, in the style of recent Apple, Windows, WhatsApp and SaaS updates, with plainer and more direct wording.

- **One design system.** `app/globals.css` now holds the colour, type, spacing, radius, shadow and motion values. Buttons share `components/ui/controls.module.css`. The navy, gold and al-Mogran artwork are unchanged in identity.
- **Glass only on controls.** The header, compare tray and country popup are translucent. Text stays on solid surfaces. Solid fallbacks apply when a reader asks for reduced transparency or more contrast, or the browser cannot blur.
- **Motion.** A study title moves from the list into its page, switching language cross-fades, links show a thin progress line, and cards and buttons respond to hover and press. All of it is off under reduced motion and in print.
- **Arabic typeface.** Arabic text now uses IBM Plex Sans Arabic, served from this site (`assets/fonts`, about 88 KB, downloaded only when a page shows Arabic). This changes the earlier choice of system fonts only. English still uses system fonts.
- **Wording.** Long dashes are removed from interface text and several introductions are rewritten. Consent, agreement and permission wording is unchanged.
- **Accessibility fixes found on the way:** the attention dot and the Edit control on the confirmation page now have correct accessible names, the scorecard text box can be scrolled by keyboard, and an empty table header is gone.

Checks:
- Lint, `npm test`, the build and both browser suites pass.
- 19 pages in EN and AR at 1280px and 390px show no horizontal overflow.
- axe-core reports 0 violations on those pages.

No migration, permission, provider, dependency or cost change.

## A page for departments and supervisors: 19 December 2026 (merged 21 December, PR 83)

For the content bottleneck: one department can bring a whole cohort of theses. `/departments` (EN/AR, `lib/i18nDepartments.js`), linked from the footer on every page and listed in the sitemap when a site origin is set, explains:

- **What a department and its graduates get.** A permanent page per approved study, search by subject words, year, degree and type, preparation for Google Scholar, citations, deposit records and catalogue downloads. This section is shown only while public pages are on.
- **A five-step deposit drive.**
  1. Choose the work and check the university's rules on sharing full theses.
  2. Invite the graduates.
  3. Each graduate submits their own file and chooses abstract only or the full paper.
  4. A supervisor or staff member submits for a graduate only with that author's permission, naming every author exactly.
  5. An administrative review, not peer review.
- **That authors stay in charge.** There is review before anything is public, no one else chooses full-text sharing, authors can ask for withdrawal, and AI is optional through manual entry.
- **That nothing is required.** The department's official EN/AR names are welcome for consistent records; there is no form and no fee.
- **The same "what this is not" note** as the data page.
- **Contact details.**

It reads no database. It does not link to the printable flyer yet, because that arrives with the invitation PR; a one-line follow-up adds the link once both are merged.

Checks:
- `scripts/test-departments-page.js` covers EN/AR parity, the permission and choice wording, and no overclaiming.
- The knowledge browser run covers the footer link, headings, steps, note and contact links in EN at 1280px and AR at 390px.
- axe-core reports 0 violations in EN/AR at 390 and 1280px.

No migration, permission, provider, dependency or cost change.

## Home page shows the research: 19 December 2026 (merged 21 December, PR 82)

Found in a first-visit review of the live home page after the 18 December merges. With public pages on, the hero now describes what the platform is today, a free bilingual public library of research from Sudan where people can find and cite studies or submit their own, instead of "submit ... for review and future publication". A "Recently added" band under the live counts lists the three newest public studies (by the time each was approved for public access, from the same `public_catalogue()` pages the counts already read, so no extra database call): type and year, title linked to its page, up to three authors and how many more, unit or institution, and whether the full text can be read; then "Browse all N public studies". "How it works" continues past "Confirm" with the team check (an administrative check, not peer review) and the public page. "Years covered" reads "year covered" when all studies share one year. With public pages off, the home page is unchanged. Text in `lib/i18nLanding.js` (EN/AR); `latestStudies()` in `lib/public/homeStats.js`. Checks: `scripts/test-home-stats.js` (ordering, fields, wording) and the knowledge browser run (EN 1280px, AR 390px); axe-core 0 violations on the home page in EN/AR at 390 and 1280px. No migration, permission, provider, dependency or cost change.

## Inviting researchers: link preview, printable call for research and "Share the call": 19 December 2026 (merged 21 December, PR 81)

Launch work on the content bottleneck: make it easy for anyone to pass the invitation on. A shared link to the home page, the submission page or any page without its own card now shows a preview image: `/share.png`, one bilingual 1200x630 card (Arabic right, English left, navy and gold with the al-Mogran streamlines), drawn once at build time from fixed wording and announced as `og:image`/`twitter:image` from the root layout only when `PUBLIC_SITE_ORIGIN` is set. Research record pages keep their own card. The site description used by link previews no longer says "future publication": it now describes the public library. `/submit/flyer` is a printable call for research on one A4 page: Arabic and English side by side, three steps, four reasons (wording limited to live features: "prepared for Google Scholar", citation and deposit record, copyright and withdrawal, free with no account), a QR code of the public submission address only, the contact email and WhatsApp, and the not-peer-review, not-endorsed note; `noindex`. The page around it offers Print and a "Share the call" row (WhatsApp, Telegram, Facebook, LinkedIn, device share sheet, Copy link) with a prefilled message in the reader's language; the same row and a link to the flyer appear in a new "Help us reach researchers" section on `/about`. Wording in `lib/i18nInvite.js`; the next/og fonts and line helper moved to `lib/public/ogDraw.jsx` (shared with the record card). Checks: `scripts/test-invite.js` and the knowledge browser run (flyer columns, QR, print view, share link, preview meta and image); axe-core 0 violations on /, /about and /submit/flyer in EN/AR at 390 and 1280px; the printed flyer is one A4 page and its QR code decodes to the submission address. No migration, permission, provider, dependency or cost change.

## "About the platform" page: 16 December 2026 (merged 18 December, PR 79)

For presenting the platform to departments, supervisors and scholarship reviewers. `/about` (EN/AR, `lib/i18nAbout.js`) explains why the platform exists, how a study becomes public (submit, check and choose sharing, administrative review that is not peer review, then a public page with citation and share links, search, data downloads and Google Scholar preparation; authors keep copyright and can ask to withdraw), who can submit (any institution; public pages start with approved University of Khartoum records), how AI is used and its limits (Gemini suggestions checked by the submitter or manual entry; explanations only with the authors' permission and only from the approved title and abstract, quoting it; the platform's rule against invented numbers, findings or sources), what appearing here means (the same disclaimer as the data page), that it is free with no account or advertising, and how to get in touch. It reads no database. Linked from the footer on every page and listed in the sitemap when a site origin is set. Checks: `scripts/test-about-page.js` (EN/AR parity, no overclaiming) and the knowledge browser run (EN 1280px, AR 390px). No migration, permission, provider or cost change.

## "Before you start" on the submission page: 16 December 2026 (merged 18 December, PR 78)

Launch onboarding. `/submit` now opens with a short "Before you start" panel above the form, in English and Arabic: what to have ready (the final PDF or DOCX under 20 MB; name and an email, WhatsApp optional; for someone submitting on behalf of others, every author's name and their permission; the sharing choice, with the full paper only where the submitter has the right, and a pointer to university rules for theses) and what happens next (details filled from the file or typed, checked and corrected; confirm, with the private link kept to oneself; the platform team reviews and nothing is public before that; once approved, a public page with citation, share links and a printable deposit record). It closes with "free, no account, a few minutes, withdrawal can be requested later" (V5 terms §8). Two columns from 640px, one on phones; hidden while a recovery prompt is shown. Text in `lib/i18nSubmissionUX.js`; the knowledge browser run checks the items and layout in both languages. No change to the form, its fields, the agreement or the flow; no migration, permission, provider or cost change.

## OAI-PMH harvesting endpoint for repositories and aggregators: 16 December 2026 (merged 18 December, PR 77)

Launch backlog after day 7. `/oai` is an OAI-PMH 2.0 data provider (`lib/public/oai.js`, `app/oai/route.js`), so open-access aggregators such as BASE, CORE and OpenAIRE can harvest the public records and list them in their own search services. It serves simple Dublin Core (`oai_dc`) built from the same allowlisted functions as the research pages: `public_catalogue()` to enumerate and `public_record()` for each record's abstract. Each record carries its titles (EN/AR), authors in order, abstract(s), institution, year, type (with the `info:eu-repo` thesis level only when the degree names it plainly), full-text format, open or metadata-only access, its public page address and a copyright line. No supervisor names, LinkedIn links or confirmation tokens. Datestamp = the date the record was approved for public access; identifiers are `oai:<site host>:<public id>`. All six verbs and every protocol error are implemented; 25 records per response with stateless resumption tokens; withdrawn records simply disappear (`deletedRecord` "no"); no sets; GET and form POST; 120 requests per client per 10 minutes, keyed like the export; 503 with Retry-After on any database error, never a partial list; `noindex`.

The endpoint answers 404 until `PUBLIC_SITE_ORIGIN` is set, because record identifiers name the site's permanent host and must not change after harvesting starts; the "Use this data" page mentions it only then. Registering the endpoint with BASE, CORE or OpenAIRE is a founder decision (outreach), best made after the permanent domain. Checks: `scripts/test-oai.js` (18 checks; every response is validated with `xmllint` against the published OAI-PMH, oai_dc and oai-identifier schemas, local copies in `scripts/fixtures/oai/`). No migration, permission, provider, dependency or cost change.

## Launch kit and accessibility audit: 16 December 2026 (merged 18 December, PR 76)

`docs/launch-kit.md` holds a three-minute demo script, public announcement and department-note drafts in English and Arabic (nothing sent), and the results of an accessibility and speed audit. The audit used axe-core 4.14 (WCAG 2.0 to 2.2 A/AA plus best practice) on eight public pages in English and Arabic at 390 and 1280 pixels, against a local production build serving the three real records. Fixed: the language button's and the WhatsApp country picker's accessible names now contain their visible text (WCAG 2.5.3); standalone links that were 17 to 20 pixels tall now meet the 24-pixel target (2.5.8), 44 pixels for the catalogue shortcuts and "Choose different studies". No other violations and no horizontal overflow. Warm live pages answer in 0.26 to 0.36 seconds, and a cold start takes 1.2 to 1.5 seconds. The knowledge browser run now asserts the button name and the target sizes.

## Related studies and what the authors leave open: 15 December 2026 (merged 18 December, PR 75)

Each public research page now ends its reading path with two panels, both without AI. "Related public studies" (`lib/public/relatedStudies.js`) takes up to six distinctive words from the page's title and abstract (title words weigh three times, generic academic words are skipped, simple plural and Arabic article folding), runs the same `public_catalogue()` search anyone can run for each word (plus one count), and lists up to three other public studies that share at least two words not used by every public study, ranked by how rare the shared words are. The shared words are shown as the reason, with a note that shared words do not mean agreement or similar quality. A failed search hides the panel; no match shows an invitation to submit related work. The panel streams separately so it never delays the paper. "What the authors leave open" quotes, exactly, the limitation and future-research sentences of the abstract picked by `lib/public/researchDesign.js` wording, and is omitted when the abstract states none. On the three live records: the insurers study relates to Financial Dynamics (financial, performance) and the SME study (armed, conflict); Financial Dynamics relates to the SME study (economies, development); the SME study has no match yet. Checks: `scripts/test-related-studies.js` and the knowledge browser run (EN 1280px, AR 390px). No migration, permission, provider or cost change.

## Dependency updates and status clean-up: 17 December 2026 (merged 18 December, PR 80)

Patch and minor updates ahead of launch: `next` and `eslint-config-next` 16.5.1 to 16.5.2 (pinned, released 15 December), `@supabase/supabase-js` 2.115.0 to 2.120.1, `jszip` 3.10.1 to 3.10.2 and `libphonenumber-js` 1.13.13 to 1.13.18 within their existing ranges, and a lockfile-only `npm audit fix` for a moderate ReDoS advisory in the development-only `semver` used by the lint plugins. `npm audit` reports 0 vulnerabilities (production and development). `mammoth` stays at 1.12.2 until a check against a real DOCX. In this file, bug N is marked closed (released 12 December, PR 59), the duplicated "no DOM harness" item is merged into one accurate line, and the stale Gemini-default item is marked done after checking the code. No behaviour, migration, permission, provider or cost change.

## Why submit and live counts on the home page: 15 December 2026 (merged 16 December, PR 74)

The home page now gives authors reasons to submit and shows honest live counts. When public pages are enabled and at least one record is public, an "On the platform now" band shows the number of public studies, distinct researchers named on them (by name as recorded) and the years covered, computed by `lib/public/homeStats.js` from the same `public_catalogue()` pages anyone can browse; nothing is estimated, and the band is omitted when the catalogue errors, is too large to page within 1.2 seconds, or is empty. A "Why submit your research here" section lists four reasons (findable and prepared for Google Scholar; correct citations and reference-manager files; the author chooses what is public, keeps copyright and can ask to withdraw, as in the V5 terms §8; little effort, free, no account), the AI-permission note, who can submit, and links to submit and browse. Text lives in `lib/i18nLanding.js` (EN/AR with Arabic dual and plural forms). Checks: `scripts/test-home-stats.js` and the knowledge browser run (EN 1280px, AR 390px). No migration, permission, provider or cost change.

## Catalogue download and "Use this data": 15 December 2026 (merged 16 December, PR 73)

Launch plan day 4. `/research/export?format=csv|ris|bibtex` downloads every public record, or every record matching the current search and filters, as one file: CSV (UTF-8 with a byte-order mark so Excel shows Arabic; formula-looking cells neutralised), RIS for Zotero/Mendeley/EndNote, or BibTeX. It pages through `public_catalogue()`, the same function and filters as `/research`, so it lists exactly what the catalogue lists; that function omits abstracts and supervisor names, and so does every export. A failed page fails the whole export (no partial file), the result is capped at 5,000 records, and requests are rate-limited per client (30 per 10 minutes, keyed like the document route). The catalogue shows "Download these results: CSV · RIS · BibTeX", and a new page, `/research/data`, explains the files column by column, the JSON API, ideas for researchers, how to cite the dataset, and the reuse terms (bibliographic details reusable with credit; abstracts and documents stay under the authors' copyright). Added to the sitemap. Unit checks (`scripts/test-catalogue-export.js`) and the knowledge browser checks cover it. No migration, permission, provider or cost change.

## Printable deposit record for authors: 15 December 2026 (merged 16 December, PR 72)

Launch plan day 3. Each public record has a printable deposit record at `/research/<id>/deposit`, linked from the research page ("Are you an author? Print a deposit record") and from the author's private publication-status panel once the work is public. It shows the title, authors, supervisor, type of work, unit, institution, year, the date the record was approved for public access (Khartoum time), the permanent address with a QR code, and the citation. It prints on one A4 page without the site header or footer, and "Save as PDF" in the print window keeps a copy. It is made only from the allowlisted `public_record()` fields through the same read as the research page, so anything not public is the same neutral not-found, and it is `noindex`. The page says plainly that it records a deposit on this platform only and is not a degree, transcript, peer review, accreditation or originality certificate, nor issued by any university; a live check of the address or code always shows the current state. New dependency: `qrcode-generator` 2.0.4 (MIT, no dependencies of its own), pinned. Unit checks (`scripts/test-deposit-record.js`) and the knowledge browser checks (English desktop, Arabic mobile, print media) cover it; the QR code was decoded locally from the printed PDF and the mobile screen. No migration, permission, provider or cost change.

## Share image and share buttons for each study: 15 December 2026 (merged 16 December, PR 71)

Launch plan day 2. A shared research link now shows a proper preview. Each public record has a 1200x630 image at `/research/<id>/share.png`, drawn on request from the allowlisted public fields only (title, type, year, up to three authors, unit, institution in English and Arabic) in the navy, gold and al-Mogran identity of the home page. The card is in the language of the record's main title; Arabic is drawn right to left with joined letters (`lib/public/arabicShape.js`, needed because the image library mismeasures Arabic words). The page announces it as `og:image` and `twitter:image` (summary_large_image) only when `PUBLIC_SITE_ORIGIN` is set, with a version parameter that changes when the drawn text changes. The image route reads through the same `public_record()` call as the page, so anything not public is the same neutral 404; it is cached for 10 minutes. Fonts: IBM Plex Sans Arabic (SIL OFL, `assets/fonts/`), about 125 KB, no new npm dependency.

Each record page has a "Share this research" row: WhatsApp, Telegram, Facebook, LinkedIn and X links to each service's own share page with a prefilled message in the reader's language, the device share sheet where the browser has one, and Copy link. No third-party script, widget or tracker is loaded and shares are not counted. Unit checks (`scripts/test-share-card.js`) and the knowledge browser checks (English desktop, Arabic mobile) cover the text, links, meta tags and image response. No migration, permission, provider or cost change.

## Google Scholar indexing tags: 14 December 2026 (merged 15 December, PR 70)

Public paper pages carried only Open Graph text, so Google Scholar had no bibliographic metadata to index. Each public record page now emits Highwire `citation_*` tags (title, every confirmed author in order, year, awarding institution for theses, language, abstract) and a schema.org `Thesis`/`ScholarlyArticle` JSON-LD block, built only from the allowlisted `public_record()` fields by `lib/public/scholarMeta.js`. Nothing is invented (no journal, publisher, DOI or pages). The values are the same in every interface language. There is no `citation_pdf_url`: the public file route answers with a 60-second signed link on another host and is marked noindex, which does not meet Scholar's same-site full-text rule, so Scholar indexes from the complete abstract on the page. Sitemap and robots were already correct (all three public records listed). Unit checks: `scripts/test-scholar-meta.js`; a local production build rendered the tags for the real records in English and Arabic. Indexing itself is Google's and can take weeks.

## Administrators can delete a submission: 12 December 2026 (merged 29 December, PR 64; migration 0023 applied)

Delete on the review page hides a submission at once from the queue, staff pages, every public path, the AI reader and the researcher's private link; it can be restored for 30 days from Recently deleted, then its files and rows are removed for good, leaving one audit event without title, names or contacts. The founder approved on 22 December 2026 that the purge also erases the paper's AI extraction runs (`ai_generations`). Migration 0023 was applied to production on 29 December 2026 before the merge. Tested on local Postgres 16 and in English/Arabic browser checks with synthetic data. See `docs/admin-review.md`, "Deleting a submission". The pilot scorecard leaves a deleted submission out from the moment it is deleted (it reads `papers.deleted_at`, so it also needs 0023 first).

## Two-study comparison with prepared questions: 12 December 2026

A comparison is now exactly two studies, labelled A and B (أ and ب) on every surface: the header, the questions, the details table, the AI explanations, the selection tray and the reading brief. Selection in the catalogue and question search stops at two and keeps the chosen pair in a tray that stays on screen. The comparison API, provider prompt and schema accept two studies only (S1, S2). Older three-study links open a page that offers the three possible pairs instead of failing; the reading brief accepts one or two studies.

There is no free-text question box any more. The page offers up to five prepared questions (aim, method, sample and setting, findings, stated limitations) and shows only those both abstracts address, decided without AI from the quoted research-design rows. A question carried over from question search is offered only when its words match a passage in both abstracts. Each question is answered at once by the two verbatim quotations; "Explain with AI" is an optional second step, one provider call per click within the existing 10-per-client and 50-per-day caps, and a repeated click reuses the answer on the page. Questions left out are named. The fixed "Questions to take further" list was removed from the page (its one caveat, that similar wording does not establish agreement, quality or originality, now sits under the header); the downloadable reading brief still ends with those prompts. No migration, permission, provider or cost change.

## Smarter study comparison: 12 December 2026

Comparison now shows research-design rows for every selected study: aim or question, method, sample and setting, key findings, and the limitations or future work the authors state. Each row quotes up to two sentences from the approved abstract, picked by common research wording in English and Arabic. No AI call or reader permission is involved, nothing is rewritten, and an empty row says the abstract does not state it. The page discloses that wording-based picking can miss or misplace a sentence. The full abstract is folded under "Show full abstract". The reading brief carries the same rows.

The AI reader now answers the reader's question study by study, above the table: for each study it says whether the abstract addresses the question (yes, partly, no), gives one sentence with exact supporting quotations, and then up to three cross-study relations that each cite two studies. A "no" carries no model text. Studies whose authors have not allowed AI reading are no longer a blocker for the others: they are named and never sent to the provider, and the rest are answered. One explicit click still makes exactly one provider call within the existing 10-per-client and 50-per-day caps. No migration, permission, provider or cost change. Checked on the three live public abstracts through a local stub; real Gemini output for the new answer shape is still to be reviewed after release.

## Pilot scorecard for administrators: 12 December 2026

Phase 4 M2 asks the founder to track confirmed submissions, approved records, missing-data reasons and the review backlog each week. Until now those were counted by hand. A new administrator-only page, `/admin/scorecard` (API `GET /api/admin/scorecard?since=YYYY-MM-DD`), computes the parts of the weekly scorecard in `docs/pilot-kit.md` that the database can answer, for submissions started on or after a date: started/confirmed, review outcome of confirmed submissions (no review row counts as waiting), awaiting a decision with the age of the oldest, needs-changes, extraction status and failure reasons (older rows without a recorded reason are labelled, not guessed), hand entry, AI reader permission (latest choice per paper) and existing activity counts. Counts only; no titles, names, contacts, ids or tokens. Volunteers and non-staff are refused before any table is read. No migration, write, permission or provider change. Unit checks (`scripts/test-admin-scorecard.js`) and bilingual browser checks (desktop English, mobile Arabic) cover it. Not yet run against production data; release status is established by the PR checks and deployment.

## First real two-study AI comparison: 12 December 2026

A new V5 submission (insurance-company financial performance, k2yv2v9p69bn) was extracted in one pass, confirmed and approved; its reader permission was recorded by the single agreement checkbox. With two permitted public studies, the multi-study reader was tested on real sources for the first time. The single-study reader and an Arabic two-study comparison returned exact, correctly attributed quotations from both studies and kept their methods distinct. An English two-study comparison timed out at the 25-second single-study deadline (logged outcome timeout, gemini-4-hydrogen). Comparison now has a 50-second provider deadline, a 60-second route limit and a 60-second browser wait. Supervisor review of answer quality remains a separate step.

## Live reader evaluation on the newest model: 11 December 2026

The reader quality check from November (branch `codex/reader-quality-evaluation`, never opened as a PR) is now a manual-only workflow, `reader-quality-live`, described in `docs/knowledge-validation.md`. Run once against the current production deployment (commit `2af1e59`, `gemini-4-hydrogen` with the overload fallback): 3 of 3 cases passed, with exact quotations, a correct Arabic distinction between proposed and tested, and a correct refusal for a detail the abstract does not contain. No provider errors in this run. This is a smoke check on one record, not a reliability rate; real two-study quality still needs a second record with reader permission.

## Comparison clarity, newest free reader model and keep-alive: 11 December 2026

Production database was found paused on 8 December (Supabase free-plan inactivity) and restored by the founder. A daily GitHub Actions request to `/api/research` (PR #54) now keeps it active and fails visibly if the public API is down.

Comparison (PR #55): checkboxes appear only after Compare studies; the count is capped at the number of listed studies; when AI comparison is refused, the page names each study lacking reader permission and says only its author can allow it. No permission was granted. Financial Dynamics (submitted 16 November under V4, opt-in not chosen) remains without reader permission; V5 submissions receive it through the single agreement checkbox.

Reader, comparison and article drafts use `gemini-4-hydrogen` (Production env, newest free-tier text model per Google's pricing page on 11 December; paid Gemini 4 models stay refused). Extraction stays on `gemini-3.5-flash-lite`. Real reader calls on the permitted record returned exact, correctly attributed quotations in English and Arabic, but 2 of 6 calls failed within about one second. PR #56's logging showed Google returning HTTP 503 for gemini-4-hydrogen (3 of 9 calls); the cause is provider capacity, not the application. Such overloads now retry once on gemini-3.5-flash-lite within the same deadline. To revert the model, delete both Production variables and redeploy.

UI/UX audit (same day): a read-only Playwright crawl of every public page, admin sign-in, an invalid private link and an unknown address, in English and Arabic at 1280px and 390px, with screenshots reviewed. Fixed: header/footer narrower than page content (one shared 64rem column now); unreadable teal links on the navy research heroes; the filter panel stretching into an empty box; Compare studies moved next to the result count instead of a separate boxed bar; English titles in Arabic result lists aligned with their author lines; consistent back links on comparison, discovery and directions; comparison help pointed at abstracts "below" that are above; closed "Plan a follow-up study" panel twice the height of the other record-page panels; a page heading and short introduction on the submission form; a heading on the unrecognised private-link page; a bilingual not-found page (the default was English-only); an Arabic admin tab title; and a discovery example question left over from test data that matched no real study. Arabic examples now use English questions with a note, because the published abstracts are English-only. Not changed: the AI reader's expected 404 for studies without reader permission (a console message only).

## Single-study follow-up planning: 19 November 2026

Students can open Plan a follow-up study directly on a public paper, without selecting an unrelated second paper. The same compact bilingual planner keeps proposals in browser memory and exports a source-linked plan. One-study exports include the approved abstracts verbatim, a visible one-source limitation and tailored supervisor questions. Comparisons still require two or three studies.

Every export rechecks publication eligibility; a missing, withdrawn or mismatched source suppresses the file. The ordinary planner makes no AI call and does not require reader permission. It does not grant permission or infer a research gap. No schema, provider or cost change.

Hosted checks cover single-source English/Arabic exports, missing abstracts, unavailable or mismatched records, retained notes on failed download, and desktop/mobile interaction. Real supervisor feedback and multi-study Gemini quality remain pending genuine eligible sources. See PR checks and exact deployment for release status.

## Single submission checkbox: 18 November 2026

Version 5 includes the AI reader and reviewed articles in the general terms. New submissions accepting V5 show one unchecked checkbox, in English or Arabic. The exact complete agreement is the immutable permission notice. Finalization records the permission in the same transaction as the paper; failure rolls back both, and retries cannot regrant after withdrawal. No browser-storage handoff or second confirmation checkbox is needed for V5. Previous versions retain their original optional consent flow and evidence.

Reader/article processing remains limited to approved public titles and abstracts. Manual metadata entry, sharing choices, public eligibility and editorial review remain. Permission can still be withdrawn from private research settings. No existing paper receives a new grant.

Release: migration 0022 seeds V5 inactive. Deploy compatible application code before activating only V5 EN/AR. To revert the offered terms, reactivate V4 EN/AR without deleting V5 or changing any acceptance or permission record. Hosted checks cover exact legal hashes, transactional rollback, retry after withdrawal, old-version compatibility and bilingual single-checkbox rendering. See PR checks and deployment evidence for completion status.

## Live public workflow validation: 18 November 2026

An explicit hosted HTTP check passed against the production catalogue, both language versions of comparison/planning markup, bilingual reading-brief downloads and invalid-selection rejection (run 44324705445). Source links, attachment headers and no-store exports were checked. No private token, credentials, submissions or AI calls were involved. This is real public HTTP validation, not browser interaction, visual review or Gemini output evaluation.

Read-only production checks found two public records, with only one eligible for the optional AI reader. Real two-study Gemini testing remains pending a second genuine grant. Existing permissions were not changed. The desktop browser and local process runner remain unavailable due to a host startup error; cloud validation does not depend on them.

The public-validation workflow supports explicit manual runs with two public IDs. It has no schedule. The pilot guide now includes comparison and research planning as an optional reader/supervisor task; recruitment and contacting submitters are not required to continue development. No participant feedback is fabricated.

## Guided follow-up planning: 17 November 2026

Phase 4 M3 now includes a compact planning section on study comparison. Students record a proposed question, replication/extension/new-context approach, the source finding or limitation to build on, and feasibility needs. A downloadable text plan combines the existing source-linked reading brief with a clearly separate student-proposals section. Empty fields stay unspecified; the platform does not infer gaps, methods or findings.

Notes exist only in component memory. They are not sent to the server or Gemini, placed in URLs, stored in browser storage or saved by the platform. The interface warns users to download before leaving or changing the comparison, and ordinary page departure warns while a draft exists. Each download rechecks all public sources through the existing reading-brief endpoint; missing sources prevent export and leave notes intact. Requests have a 20-second deadline and are cancelled on unmount. Source eligibility after downloading cannot be guaranteed; the brief carries its existing timestamp and source links.

Hosted unit and bilingual desktop/mobile browser tests cover separate attribution, source withdrawal, retry, retained notes, downloadable content and no note transmission/storage. No migration, new provider, permission expansion or automatic research claim. Real multi-study Gemini evaluation remains pending enough genuinely eligible sources; Phase 4 is not marked complete.

## Comparison availability recovery: 17 November 2026

The multi-study reader now displays its initial availability check and offers Check again after an unavailable or changed source. Retrying rechecks server eligibility without generating an answer, spending an AI request, changing the selected studies or discarding the question. A stale answer is cleared. Provider generation still requires a separate explicit action, and all existing server permission, source-freshness and evidence checks remain.

Hosted bilingual browser regression covers unavailable checks, recovery, no automatic generation and a subsequent successful answer using synthetic sources. Real multi-study provider quality remains pending two genuinely eligible studies. No database or permission change.

## Simpler submission choices: 17 November 2026

Gemini remains the automatic default when offered by the server. A small manual-entry action replaces the processing selector; switching processing clears the required acceptance. Full-paper sharing remains selected by default with abstract-only available. One expandable section contains processing details, the unchanged submission agreement and optional reader/article notice. Two unchecked choices remain beside Submit. Required wording reflects automatic versus manual processing; optional notice failure never hides the required agreement or creates permission.

This is a presentation change using the existing agreements and exact permission hashes, not a new grant or expansion of data use. Existing papers, recorded acceptances, the extraction pipeline and server gates are unchanged. EN/AR hosted browser checks cover the combined disclosure, defaults, manual fallback, unavailable optional notice and server-only manual mode.

## Downloadable reading brief: 17 November 2026

The comparison page offers one Download reading brief action. The bilingual UTF-8 text export includes the current question, selected study titles and years, exact keyword-matched abstract passages, source links and existing supervisor prompts. It is explicitly a dated reading aid, not generated synthesis, a literature review or proof of originality. Missing passages are stated, not inferred.

The export rechecks every study through the existing public-record path on each request. Missing or withdrawn sources suppress the entire file; database failures return unavailable. Links use the configured site origin, never a request Host header. Responses are no-store, noindex and plain text attachments; private tokens, contacts and AI answers are excluded. No provider calls, new permissions, database migrations or document-download metric increments.

Hosted handler and bilingual browser checks cover downloads, source links, missing sources and request validation. PR checks and the exact production deployment establish release status.

## Article readiness feedback: 17 November 2026

The article workspace now reports the specific blocking prerequisite: publication, missing or withdrawn reader/article permission, or absent public abstract. A Check again action refreshes eligibility after the prerequisite is addressed. Diagnostic reads run only after the existing administrator and paper-access checks. Read failures or concurrent state changes show unavailable, not a fabricated permission state. Generation remains gated by knowledge_source and never starts automatically. No permission is granted or altered by these diagnostics.

Hosted handler and bilingual browser tests cover missing/withdrawn permission, unpublished research, missing abstract, failed diagnostics, denied access and refresh from blocked to eligible. Existing permissions, article drafts and production research are unchanged. Release status comes from PR checks and the production deployment.

## Submission and review simplification: 17 November 2026

The submission terms and optional reader/article permission now appear together beside Submit. Both start unchecked. The sharing and extraction choices remain visible, while full notices stay expandable. The optional selection is carried to metadata confirmation using a tab-local, token-digest-scoped record with a one-day expiry. The pending upload snapshot also preserves it for recovery. Confirmation saves the permission only after metadata is successfully confirmed, against the exact notice hash and language selected. A declined choice grants nothing. Direct confirmation visits or unavailable storage retain the explicit fallback choice. Existing permissions and agreements are unchanged.

The admin review removes History, Private notes, Versions for release and the standing Authority to publish panel. Open issues appear only when present, with resolution available. A depositor's missing authority verification and a missing reviewed file are handled at the approval action, never silently inferred. Audit data and server publication gates remain intact. No database migration or production-content change.

Hosted bilingual browser tests cover the two visible choices, carried selection, no early grant, confirmation failure, skipped choice, permission failure, and simplified review. Handoff tests cover cross-paper isolation, expiry and storage failures. PR checks and exact production deployment determine release status.

## Multi-study reader pilot: 16 November 2026

The comparison page adds an on-demand reader for two or three public studies. Every study must pass the existing knowledge_source publication and optional-permission checks. The server sends only approved titles and abstracts, labeled S1-S3, and the reader's question. Each answer is limited to four claims, with exact quotations tied to the correct study and source language. Comparison claims require at least two distinct studies; the answer must cite at least two studies overall or report insufficient evidence. Coverage is displayed explicitly.

One Gemini request uses the existing reader model/profile and shared client/global AI limits. There is no automatic retry, persistence, article publication, external search, full-text processing or schema change. Before releasing the answer, all source hashes and permissions are checked again. A changed, withdrawn or inaccessible source suppresses the whole answer. Exact-quote checks do not prove semantic entailment; the interface requires readers to inspect the evidence. This is not a systematic review, quality ranking or research-gap engine.

Browser waits are bounded and cancelled on selection, question or language changes. Hosted tests use synthetic sources and provider responses. Real multi-study provider quality remains unverified until at least two genuine eligible studies are available. Do not create production fixtures or republish withdrawn records for validation. PR checks and the exact production deployment establish release status.

## Reader request reliability: 16 November 2026

Before adding cross-study generation, the reader request lifecycle now isolates each paper/language session. A language switch preserves the typed question but clears the answer and article until eligibility is checked again. Unmount cancels waiting and late responses cannot update the new session. A synchronous in-flight guard prevents overlapping asks; the browser waits at most 35 seconds for an answer and 10 seconds for optional source discovery. Cancel waiting retains the question. There is no automatic retry or browser answer cache.

Browser cancellation stops the client wait; a provider request already received by the server may still complete within the existing provider deadline and consume its quota. Server permission, freshness and evidence checks are unchanged. Hosted browser regression covers late responses after cancellation, timeout and language switch, followed by a successful retry, in EN desktop and AR mobile. No database or production-content change. PR/deployment evidence determines release status.

## Question-focused comparison: 16 November 2026

Question discovery now offers selection of two or three returned studies and carries the question into comparison. Comparison shows verbatim matching passages in both source languages, preserves the full abstracts and source links, and lets the reader refine the question or return to search. Missing passages are explicit. This is a reading aid, not automated synthesis or an agreement/conflict classifier. Existing publication checks run before any passages are returned; an unavailable source still hides the entire comparison.

No new provider request, permission, database migration or dependency. Hosted unit and bilingual browser tests cover the question-to-selection-to-comparison flow. Release status is established by PR checks and the exact production deployment.

## Connected research directions: 15 November 2026

The next Phase 4 increment connects eligible research pages to reviewed directions that cite them. The optional Build on this research section shows at most three questions and links directly to stable card anchors. Cards link onward to question discovery. Every supporting source is rechecked; changes, withdrawal or failed reads hide that link. The section streams independently so the paper can render before optional direction checks finish. No extra AI call, database migration or permission expansion.

Quotation matching uses NFC rather than NFKC so superscript units retain their meaning. Tests cover related-source selection, co-source withdrawal, failures, limits and unit distinctions. Hosted browser regression checks absence of unrelated suggestions in both languages. Live visual inspection remains blocked by the desktop browser startup failure. CI and deployment evidence in the PR determine release status.

## Question discovery: 14 November 2026

The next Phase 4 increment adds /research/discover, linked from the catalogue. It extracts up to six distinct meaningful words from an English or Arabic question, retrieves bounded candidates through existing public catalogue checks, then rechecks up to twelve records before displaying up to eight matches. Results show verbatim abstract passages or explicitly say the match is title-only. Retrieval failures hide all results; withdrawn records disappear on the next request.

This is keyword discovery, not semantic retrieval, translation, an AI answer, or proof of a research gap. No provider call, new permission, schema change, embedding store or extra dependency is added. Existing catalogue search remains available. Hosted tests and the deployment record establish release status. Live desktop browser inspection remains unavailable due to the Codex host startup failure.

## Phase 4 article and directions update: 13 November 2026

Real Gemini smoke checks passed for English method/sample questions, refusal of unsupported effect sizes, an Arabic proposal-versus-result question, and bilingual article generation. One successful generation is not a reliability benchmark. Earlier provider-stage failures did not recur; their precise cause remains unconfirmed. PR #38 adds safe failure categories and is deployed at `18675379`.

The current article draft was revised with a grounded opening, clearer English and Arabic, and a supported closing, and saved as version 3 without publication. The next code increment adds platform-owned original-research and submission links, with a brief invitation about discovery and cumulative research. These links are separate from generated claims and previewable in the editor.

M3 now has its first prepared bilingual direction card, based on one approved public abstract: mapping how recovery-support requests move between industrial SMEs, banks and institutions in Khartoum. The suggestion is explicitly inferred, with exact evidence, source freshness checks, feasibility considerations and supervisor questions. It is not a novelty claim, an automated synthesis engine, or supervisor approval. Hosted CI and deployment verification determine release status.

## Phase 4 value package released: 24 October 2026

PR #29 implements simpler admin review, navy/gold public styling, a separately optional abstract reader, and bilingual articles requiring explicit editorial publication. Application head `2c783f59` passed hosted regression, EN desktop/AR mobile browser workflows and fresh/upgrade Postgres 17 tests. Provider responses in those tests were simulated; live Gemini reader/article output is not yet verified.

Migration 0021 was applied and independently verified on Production on 22 October. There were 41 papers, zero new permissions and zero articles; existing public research remained available. RLS and server-only RPC access were verified. Production `RESEARCH_KNOWLEDGE=enabled` was added for the next build. Released through PR #29, merge `1993837a`, on 24 October. Production deployment `dpl_EroQbwrUBFxuUJS2heeCLY69W5gE` is READY with the live alias. The live catalogue, research page and signed-in administrator queue/review were checked in the browser. The existing real paper remains public and its reader is correctly absent without optional permission.

Existing full-document Gemini submission extraction is unchanged. The new reader uses approved titles/abstracts only and appears only after the rights holder grants the optional permission on the private confirmation page. No acceptance is rewritten. Cross-study synthesis and Explore research directions remain later work, now explicitly grounded in cumulative research (see docs/vision.md and PHASE_4_PLAN.md). Recruitment remains optional.

## Phase 4 M2 preparation: 2026-10-20

Phase 4 M1 is released through PR #27, merge `139ca803`. The final PR head passed both hosted test jobs and the Vercel build. Production deployment `dpl_C7cCMNegTZEbU7jpxd8qUrSwUxiZ` is READY with the live alias and matching commit, rechecked on 2026-10-20. The live admin decision form and public paper were verified on 2026-10-18 after release. This supersedes the pending-release wording below.

M2 preparation is ready in [the pilot kit](docs/pilot-kit.md), with bilingual invitation drafts, session tasks, a private-note template and scorecard definitions. Recruitment, participant sessions and findings are still pending. No invitations were sent, participant data collected, or new services enabled. The founder should select five willing participants, including three authors with eligible genuine deposits, before expanding toward the optional 10–20 record target. Keep completed notes private; this repository contains blank templates only. M3 research directions remains subsequent work.

## Phase 4 M1 implementation: 2026-10-18

PR #27 adds explicit admin publication decisions and confirmation before removing an approval. Current public availability replaces outdated pre-launch wording. Authors can check publication status from their private confirmation page and open the separate public link only while eligible. Both languages are supported; failures show unavailable rather than a misleading publication state.

Hosted GitHub checks on `bfc71600` passed lint, production build, existing regression suites, private-status handler cases and Chromium EN desktop/AR mobile workflows with synthetic intercepted APIs. The Vercel Preview build is READY. No production data, schema, agreements, extraction settings or keys changed. Release requires green checks on the final PR head; verify the production alias after merging. Phase 4 M2 is the next milestone; the research-directions pilot remains later work.

## Current launch status: 2026-10-18 (Khartoum)

This dated update supersedes earlier statements that the catalogue is off, the origin is unset, or the full-text restriction must remain active.

Phase 3 M0-M6 and the public launch are complete. Production serves the accepted submission flow, automatic free-tier Gemini with manual fallback, founder review, catalogue/search, citations and activity metrics. One genuine record is approved; development/test records remain private.

On 2026-10-17 the founder explicitly authorized public full text and indexing. `PUBLIC_SITE_ORIGIN=https://research-platform-5zpu.vercel.app` is Production-only. Deployment `dpl_DpFPDNPrXvVkoYwkwPo1zzYiEacx` (application tree at `8a1967d7`, fra1) was READY with the production alias. Live record metadata showed `index, follow` and the correct canonical URL; PDF reading and download links appeared. On 2026-10-18 robots.txt and sitemap.xml both returned HTTP 200, with private routes disallowed and the public sitemap advertised.

The founder lifted `fulltext_legal_advice` through an audited configuration change, superseding the earlier hold. **No claim is made that legal advice was obtained or that enforceability was certified.** Full text still requires the recorded permission, an eligible approved record, and an approved dissemination copy; embargo and withdrawal checks remain. The papers bucket stays private.

The founder subsequently restored publication approval on 2026-10-18 after an admin action had marked the record reviewed/private. Read-only checks then confirmed one public record, with record, abstract and full text eligible. No acceptance was rewritten; no test record was published.

Next: [Phase 4 plan](PHASE_4_PLAN.md), starting with launch usability and operational reliability, then a bounded research-directions pilot. Work remains cloud-only. No new provider, paid service, institution rollout, volunteer access or outbound campaign is authorized by this status update.

> **Release order and steps live in [`docs/release-runbook.md`](docs/release-runbook.md)** (authoritative since 2026-09-30). This file explains the reasoning; where the two differ, the runbook wins.

**Last updated:** 2026-10-15 (Khartoum). Phases 1 and 2 are closed. Phase 3 submission code is live; the founder administrator has been bootstrapped and the private admin area enabled. The public catalogue is still off. The dated entries below are historical evidence, not pending release instructions.

## Current launch preparation

- Stage F founder access is complete. Stage G is preparing genuine UofK content; the catalogue remains disabled.
- D4: a private manual request register is ready. Its private link and correspondence stay outside this repository.
- D6: the founder approved the existing free Vercel address for the initial launch. Keep `PUBLIC_SITE_ORIGIN` unset until a permanent origin is chosen; catalogue indexing remains off.
- Following the founder's instruction, 11 repeated development uploads were withdrawn through `admin_decide`. One latest equally complete confirmed reference copy remains private and marked in its review notes as a test sample. The earlier four synthetic release records also remain withdrawn.
- The cleanup preserved paper contents, uploaded files and append-only AI history. There are 40 stored papers, 15 withdrawn reviews, zero approvals and zero public records as checked after cleanup. Counts are a dated snapshot, not a quota.
- No genuine UofK publication candidate has been approved. Address approval is not publication approval.
- Current operator steps: [launch checklist](docs/launch-checklist.md). Historical entries below remain for evidence.

## Administrator rollout evidence

- Founder approved the first administrator and private admin activation. The confirmed Auth account was bootstrapped through the owner-only function; exactly one active administrator exists.
- Production `ADMIN_REVIEW=enabled`; deployment `dpl_CgnfFgZNZ2hd7nzBuZHionJizAep` is READY on application commit `15f94476`, Frankfurt. The live `/admin` page displays the staff login. The founder signed in successfully and confirmed the review queue works.
- The founder reported creating the password privately and disabling public Auth sign-ups. The connector independently verified the confirmed account, password presence and staff role; it cannot read Auth dashboard configuration.
- Four synthetic release records are withdrawn using the audited review function. Research data, acceptance evidence and AI history are retained.
- Version 4 EN/AR and automatic free-tier Gemini remain in force. Manual entry remains available. Stage E (0014) is complete. Public publication and volunteer access remain disabled.
- Work is cloud-only through GitHub, Supabase, Vercel and hosted browser checks. The isolated test project is inactive; do not run test submissions against a Preview that points to production.
- Stage F founder access is complete. The later launch-preparation section above records the request log and address decisions; volunteer onboarding remains deferred.

---

## Update 2026-10-05 — released (the runbook has the detail)

- **Production release, 2026-10-05 05:44 UTC:** `15f94476` (the reviewed stack #16–#23, one production deploy, `dpl_HLAiNGzahHCpqG11DmhQN2LSYmP6`, `fra1`). Version 4 (EN + AR) is active; Gemini reads the document by default under the free tier (`gemini-3.5-flash-lite`), with "Enter details manually" as the alternative. Verified in production with three clearly marked synthetic submissions (text PDF, manual, scanned PDF): correct acceptance records, no provider call for manual entry, thank-you only after Confirm. Admin review and the public site stay off.
- **Stage E done 2026-10-07:** 0014 applied by the founder; anonymous upload and `submit_paper` refused from outside; a signed submission still completes.
- **Next:** administrator setup (stage F) and the public site (stage G).

### Earlier on 2026-10-05

- **Stage A2 applied to production** (0018, 0019, 0020) by the founder on 2026-10-04, 23:50–23:51 UTC; all 13 checks passed and were re-verified independently (read-only): existing papers, researchers, AI history, agreements and acceptances unchanged; every agreement version (1–4) **inactive**; `extraction_policy` manual; production code still `f45dc690` and serving.
- The real Gemini test (R1) passed on the Preview on 2026-10-04 (3 requests, Production model).
- **Next:** founder approval of agreement version 4 (D2), then the release session (`docs/release-runbook.md` §4, stages B + D). Preview key cleanup is with the founder (runbook §8, item 2a).

## Update 2026-10-04 (release preparation; the runbook has the detail)

- **Stage A applied to production** (0011–0013, 0015–0017), verified, data unchanged (`docs/release-runbook.md` §7). Production code is still `f45dc690`.
- **Founder decisions of 2026-10-04:** Gemini reading is the default with "Enter details manually" as the alternative; acceptance of the applicable agreement version and the researcher's choice are enforced on the server before any Gemini call; the premature thank-you screen is fixed.
- **The Gemini API project is confirmed free tier.** Gemini reads the document itself (first pages or Word text, scans included; authors and supervisor extracted; working Production model `gemini-3.5-flash-lite`). Agreement **version 4** (EN/AR) says what is sent and that Google may use it to improve its products, with human review; manual entry sends nothing. An excerpt-only design (version 3) was withdrawn the same day. Built on the release-prep branch with migrations **0018 + 0019 + 0020** (applied to production on 2026-10-04 as Stage A2; every version inactive).
- **Until the release, production (`f45dc690`) sends every new paper's front pages to Gemini under the free tier without an agreement that says so**; the release session puts version 4 in front of every automatic reading (`docs/release-runbook.md` §4, §8).

---

## Status as of 2026-09-26

Four labels are used here and in `PHASE_3_PLAN.md`. Product intent comes from the founder's latest decisions. Implementation status comes only from code, migrations and deployment evidence.

### Implemented and verified

- **Production** serves commit `f45dc690` (merge of PR #15, the last Phase 2 PR).
  - Vercel project `research-platform-5zpu`, production branch `research-platform`.
  - Checked against the Vercel API on 2026-09-26: the public alias `research-platform-5zpu.vercel.app` points to deployment `dpl_77r2jpmzju3aEd93mjsDG7SFsj7S`, which is READY, targets production, was built from `f45dc690`, and was created 2026-09-25 21:21 UTC with `source: redeploy`.
  - It replaced `dpl_5gnPshTXaWZ6BVaNMHm5X7NBkrvz`, the deployment verified when PR #15 merged. The code is the same commit. Who triggered the redeploy, and whether any environment variable changed with it, is **unverified** (see below).
- **The Phase 1 pipeline:** submission → two-pass extraction → confirmation. Evidence is in "Phase 1 closure" below. Nothing in it has changed since.
- **Phase 2 (interface, accessibility, bilingual support, brand): complete.** The evidence is under "Phase 2 closure" below.

### Built and verified, not deployed (2026-09-26)

**Phase 3 M6 (2026-09-30):** citation export (text, RIS, BibTeX) and aggregate activity counts on public pages (`docs/public-research.md` §7a, migration `0017`). It is on branch `claude/phase3-m6-citations-metrics`, in a PR stacked on M5 (#21). **Not merged, not deployed, off** (same `PUBLIC_RESEARCH` flag); 0017 **not applied**. Verified with mocked checks (CI), independent RIS/BibTeX parsers (local), real local Postgres (concurrency, dedup, eligibility, retention) and the local Supabase stack with Chromium, including the expiry of a real signed Storage link.

**Phase 3 M5 (2026-09-30):** public research pages, browse/search and approved file access (`docs/public-research.md`, migration `0016`). It is on branch `claude/phase3-m5-public-pages`, in a PR stacked on M4 (#20).
- It is **not merged, not deployed and off**: `PUBLIC_RESEARCH` unset 404s every public route; migration 0016 is **not applied**; no real record is approved; the full-text legal restriction stays active.
- Verified with mocked checks (CI), real local Postgres 16 in every review state, and the local Supabase stack with real Storage and Chromium (EN/AR, 320–1440 px). Not verified: hosted Storage signed-link behaviour and any CDN in front of the site.

**Phase 3 M4 (2026-09-29):** the protected admin review workflow (`docs/admin-review.md`, migration `0015`, `/admin`, `/api/admin/*`). It is on branch `claude/phase3-m4-admin-review`, in a PR stacked on M2B/M3 (#19).
- It is **not merged, not deployed and inactive**: `ADMIN_REVIEW` unset 404s every route; migration 0015 is **not applied**; no account exists; the volunteer confidentiality version is seeded inactive.
- Administrators review, decide (needs changes, reviewed, approve, decline, withdraw, reopen) and manage staff, institutions and documents. Volunteers see only assigned submissions, after acknowledging the confidentiality text, and prepare recommendations only. **Nothing is published; there are no public pages (M5/M6).**
- UofK's 21 faculties and schools are seeded from the official directory as retrieved in the founder's review on 2026-09-30 (English names only). A blocking issue suspends an approval at once, and a fresh approval is needed after it is resolved.
- Not done: no submitter notification; the full-text legal condition stays an active release restriction that Approve cannot lift.
- Verified with mocked checks (CI), real local Postgres 16, and the local Supabase stack with real GoTrue tokens plus Chromium in EN/AR at 360–1440 px. Not verified: hosted Auth settings, hosted Storage signed-URL behaviour and CORS.

**Phase 3 M2B + M3 (2026-09-27):** the submission form on the acceptance flow, depositor-declared authors, Facebook removal and the LinkedIn display choice (migration `0013`), plus the prepared cutover migration `0014`. It is on branch `claude/phase3-m2b-m3-submission`, in a PR stacked on M2A (#18).
- It is **not merged, not deployed and inactive**: `SUBMISSION_ACCEPTANCE_FLOW` unset serves the legacy form.
- **Acceptance is not enforced in production** until 0014 is applied at cutover (`docs/submission-flow.md`, "Cutover").
- Verified with mocked checks (CI), real local Postgres, the local Supabase stack (PostgREST + Storage API, before and after 0014), and Chromium browser-to-database runs in EN/AR at 360–1440 px with the mock AI provider.
- Not verified: hosted Storage link lifetime, the hosted gateway/CORS, and the S3 backend.

**Phase 3 M2A:** the server-controlled acceptance and upload foundation (`docs/submission-flow.md`, migration `0012`). It is on branch `claude/phase3-m2a-acceptance-upload`, in a PR stacked on M1.
- It is **not merged, not deployed and inactive**: the endpoints need `SUBMISSION_ACCEPTANCE_FLOW=enabled`, and every agreement row is seeded inactive.
- The old anonymous upload and `submit_paper` path is unchanged and still open, so **M2A does not secure production**.
- Corrected on 2026-09-27 after review: cleanup now waits for the upload authorization's own expiry plus a margin (intent expiry does not revoke it); an authorized depositor is no longer made an author; acceptance is bound to a server-signed processing offer, so processing broader than what was shown is never recorded.
- Verified at three tiers: mocked checks in CI; a real local Postgres with a storage substitute (`run-0012.sh`); and a real **local** Supabase stack (PostgREST + Storage API, `supabase/tests/local-stack/`). Not verified on a hosted project: the authorization lifetime there (documented as 2 hours; the Storage default is 60 s), Kong and the S3 backend. See `docs/submission-flow.md`.

**Phase 3 M1:** configurable extraction (`EXTRACTION_MODE=automatic|manual`) and a complete manual metadata path. It is on branch `claude/phase3-m1-extraction-mode`, in a PR stacked on the M0 documentation PR. It is **not merged and not in production**, and migration `0011` is **not applied**.

After the correction passes:
- the manual decision (by server mode or by the researcher) is stored durably in `papers.manual_entry_at` / `manual_entry_source`;
- every provider request is preceded by a re-check that stops it once manual entry or a confirmation is recorded (already-dispatched requests cannot be recalled);
- each new paper is stamped with the submission-time processing policy, so a paper submitted during manual operation is never extracted automatically later.

Migration `0011` is a **prerequisite for deploying M1 in any mode**, and its policy row starts as `manual`.

Verified by:
- **Mocked** (in-memory database, network spy): `scripts/test-extraction-mode.js`, which runs the real route logic, and `scripts/test-confirmation-view.js`.
- **Real local Postgres 16**: `supabase/tests/run-0011.sh`, covering the migration SQL checks, the route logic, and the pre-M1 production route running against the migrated schema.
- **Localhost Chromium, mocked Supabase**: EN/AR runs at 360–1280px.

Production still runs automatic extraction exactly as before. The rollout keeps five decisions separate:
1. database readiness (apply `0011` first);
2. the submission policy row (`extraction_policy.mode`, which starts as `manual`);
3. deploying the application;
4. the production extraction mode;
5. whether the provider arrangement is suitable, which is still unverified.

See `docs/deployment.md` "Rollout". Details: `PHASE_3_PLAN.md` M1.

### Approved, not built

The founder's Phase 3 decisions of 2026-09-26:
- submissions from any institution;
- UofK-only publication at first;
- two publication settings;
- one acceptance checkbox;
- Facebook removed and LinkedIn visibility made explicit;
- administrative review;
- public pages;
- citation export;
- truthful activity counts.

These are recorded in `PHASE_3_PLAN.md` §1 as milestones M1–M6. Apart from M1 (above, built but not deployed), none of them exists in code yet.

The submission agreement in `docs/legal/` is **written but not active**. See `docs/legal/README.md` for what must be true before it can be activated.

### Proposed for later

See `PHASE_3_PLAN.md` §4: research directions, citation alerts, similarity screening, optional integrations, and the items deferred from Phase 2.

### Unverified

- **The Gemini API project's billing and data-use arrangement.** Nobody has checked it. The free-tier quota behaviour recorded on 2026-09-21 (below) is not accepted as proof of it either way. This decides whether external extraction is compatible with the agreement's no-training commitment (`PHASE_3_PLAN.md` M1).
- **The 2026-09-25 production redeploy.** Its trigger, and whether environment variables changed, are unknown.
- **Supabase plan, backup settings and storage region.** The region was recorded as `eu-central-1` on 2026-09-18; the plan and backups were never recorded.
- The rest are listed in `PHASE_3_PLAN.md` §5, each with the milestone it affects.

### Known gaps in the running system (relevant to Phase 3)

These are facts about current code, not new bugs. Each is scheduled in `PHASE_3_PLAN.md`.

- **Storage upload is not tied to the form.** Storage allows anonymous uploads into the `papers` bucket with no condition beyond the bucket name (`supabase/schema.sql`, policy "anon can upload research files"). `submit_paper` is granted to `anon`. So the form's consent and scope checks are client-side only. Scheduled in M2.
- **Social links depend on the article scope.** `confirm_researcher_metadata` stores LinkedIn and Facebook links only when `publication_scope` contains `metadata_and_article`. Scheduled in M3, which must land no later than M2.
- **Processing permission is not a real choice.** `permission_to_process` is `true` on every row. The form requires the box to be checked, and `submit_paper` rejects any other value. Under the new agreement this is replaced by the single acceptance (M2). The legacy column is kept as evidence.

### Open items carried forward

- **Bug N is still open.** The `not_research` path in `app/api/extract/route.js` sets no `failure_code`. It is cosmetic.
- **The Gemini default model is stale.** The code default in `lib/ai/providers/gemini.js` is still `gemini-3.6-flash`. Production overrides it through `GEMINI_MODEL`.
- **Correction:** `.env.local.example` does **not** exist in the repository. The technical-debt entry below that describes its `GEMINI_MODEL` comment is wrong about the file existing. `README.md` referred to it as well; as of this update `README.md` no longer does. *(M1 branch: an accurate, non-secret `.env.local.example` is added, and `README.md` points to it.)*
- **Previews share the production database.** A separate Supabase project for previews is still recommended.

---

## Phase 2 closure — 2026-09-23

**Phase 2 is closed.** It was delivered as seven milestones in ten pull requests, each merged to `research-platform` after CI and founder review:

| PR | Merge commit | Date | Content |
|---|---|---|---|
| #6 | `8d43c67f` | 2026-09-22 | M1: design token foundation |
| #7 | `eaf1341a` | 2026-09-22 | M2: submission UI migrated to tokens |
| #8 | `73be872e` | 2026-09-23 | M2: confirmation UI migrated to tokens |
| #9 | `0970112b` | 2026-09-23 | M2: button primitive |
| #10 | `5892728d` | 2026-09-23 | M2: accessible names |
| #11 | `436c745f` | 2026-09-23 | M3: site shell and landing page |
| #12 | `65cb6fb2` | 2026-09-23 | M4: bilingual EN/AR with RTL |
| #13 | `9e6ab277` | 2026-09-23 | M5: submission UX |
| #14 | `061125d8` | 2026-09-23 | M6: confirmation UX |
| #15 | `f45dc690` | 2026-09-23 | M7: brand foundation (official name, favicon) |

**Scope evidence, from the repository.** `git diff 8d43c67f^1 f45dc690` touches no file under:
- `supabase/`
- `app/api/`
- `lib/ai/`
- `lib/extraction/`
- `package.json`
- `package-lock.json`

So Phase 2 changed no migration, RPC, API route, extraction logic or dependency. The Phase 1 pipeline evidence still applies to the running code.

**Production evidence at closure.**
- Deployment `dpl_5gnPshTXaWZ6BVaNMHm5X7NBkrvz` was READY and built from `f45dc690`, and the public alias resolved to it.
- The served English pages, CSS, dictionary and favicon matched the merged code.
- Arabic rendering was verified on localhost, not in production: the production browser attempt was blocked by the session's network tunnel. The Arabic strings were confirmed in the deployed bundle.
- Production verification made GET requests only. It wrote nothing to the database or storage and made no extraction calls.

**Deferred out of Phase 2** (these did not keep it open):
- SARP name clearance, and any compact mark;
- visible SARP use, if it is ever cleared;
- the final domain;
- the Open Graph image;
- per-page titles;
- the missing space in the footer email link's accessible name ("Email:sarpcontact…").

These are carried in `PHASE_3_PLAN.md` §4.

---

> **Everything below this line is dated history** (2026-09-18 to 2026-09-21). It stays accurate for what it says, as of when it was said. Where it conflicts with the 2026-09-26 section above, the section above is current.

**Last verified (historical header):** September 21, 2026. **Phase 1 is closed.** See "Phase 1 closure" below for the evidence.

**Originally generated:** September 18, 2026, by direct query against the **current** live Supabase production database (project `mzpkiuovjppmavqkppem`, region `eu-central-1`). This supersedes the "Known issues" section of `CLAUDE_CODE_HANDOVER.md` as the current source of truth; that file's history sections remain accurate for *how* things were found and fixed.

> ## ⚠️ Read this before trusting any pre-2026-09-18 claim
>
> **The original Supabase project (`jyqvhaqyrsfqkkcxiwth`) was deleted on 2026-09-18.** It was rebuilt from `supabase/schema.sql` into a new project the same day. The schema, all six tables, all four RPCs, the RLS policies, and the `papers` storage bucket were all verified correct on the new project.
>
> **All 44 papers and 77 `ai_generations` rows are gone.** They were the founder's own test submissions, so nothing of product value was lost — but that data was the *evidence base* for several claims in `BUG_HISTORY.md` and in earlier versions of this file (the supervisor-key fix #15, DOCX header extraction #16, merge filtering #13).
>
> Those claims are still **true** — each was verified against real production data at the time and documented with specifics — but they can **no longer be re-verified by query**. For a project whose first principle is "check the database rather than trusting notes", treat them as *historical, documented, and no longer requeryable*. Do not cite them as live evidence.

---

---

## Phase 1 closure — 2026-09-21

**Phase 1 is closed.** The closing evidence is five consecutive real submissions, queried live:

| Paper | Created | Title | `title_ar` | Year | Model | Seconds to first generation |
|---|---|---|---|---|---|---|
| `32385ac2` | 15:47 | ✅ | — | 2026 | `gemini-3.5-flash-lite` | 7 |
| `230e19d6` | 15:46 | ✅ | — | 2026 | `gemini-3.5-flash-lite` | 6 |
| `dc6aa173` | 15:45 | ✅ | ✅ | 2026 | `gemini-3.5-flash-lite` | 8 |
| `c7052281` | 15:44 | — | ✅ | 2026 | `gemini-3.5-flash-lite` | 15 |
| `23e55a72` | 15:43 | ✅ | — | 2025 | `gemini-3.5-flash-lite` | 13 |

Five for five `completed`, 6–15 seconds each. `c7052281` is Arabic-only and correctly carries **no** English title — the exact case that used to force a submitter to type "No title appeared for this research" (`BUG_HISTORY.md` #20). `dc6aa173` is genuinely bilingual and carries both. Every one has a year.

The owner confirmed all four paths — PDF and DOCX × English and Arabic — working on the live deployment.

### What changed to get here

- **`GEMINI_MODEL` → `gemini-3.5-flash-lite`.** The previous `gemini-3.6-flash` exhausted its free-tier quota (5 RPM / 35 RPD, observed at 5/5 and 35/35) and produced six consecutive `api_error` / `timeout` failures between 14:45 and 15:23 on 2026-09-21. Flash-Lite's free tier is 15 RPM / 500 RPD. Those six failures are upstream quota, not defects.
- **`GEMINI_TIMEOUT_MS` deleted from Vercel**, falling through to the code default, lowered to 45s in `bbebf8b1`. At the previous 120s a 3-attempt 503 ladder would have run 371s against a 300s `maxDuration` and stranded the paper.
- **Bug P fully closed.** `SUPABASE_SERVICE_ROLE_KEY` and `GEMINI_API_KEY` now target `production` only — verified against the Vercel API 2026-09-21. `MOCK_SCENARIO` and `ALLOW_PREVIEW_EXTRACTION` are gone. Six variables remain, exactly the six that should.
- **Bug O closed** by migration `0010`, applied to production 2026-09-21.
- **CI added** — `.github/workflows/checks.yml` runs lint, build and all seven runnable suites on every push and PR.

### Live snapshot (queried 2026-09-21)

32 papers: 22 `completed`, 7 `failed`, 3 `pending`, 0 `partial`. 3 confirmed. 11 carry `title_ar`, 21 carry a year. 40 researchers, 8 without an email. 64 `ai_generations` rows.

Six of the seven failures are the 2026-09-21 quota window above (`fc5d676e`, `69ab58e5`, `55cc8520`, `f33a832e`, `fb6c03a8` — `api_error`; `d699bde4` — `timeout`). The seventh is `3f67ed08`, the CV correctly classified `not_research`. **All six quota failures are retryable** — their `failure_code` is in `TRANSIENT_FAILURE_CODES`, so opening each paper's confirmation link re-runs it against the working model.

Three papers sit at `pending` with no claim ever taken (`b36c31ec`, `3bf48456`, `bb6db427`). They need their confirmation link opened once each to trigger extraction.

### Phase 1 data cleanup — 2026-09-21, complete

Audited against production. **Zero rows written, zero rows deleted** — because the evidence said no write was warranted, not because the work was skipped.

**Bug Q.** No orphan researcher rows exist (`select count(*) ... where not linked and not submitted_by` returns **0**). The eight email-less rows are legitimate extracted co-authors — co-authors never have an email, because the platform only ever collects one from the submitter. `papers.submitted_by` is `not null` and was never touched, so all three submitter rows still carry their email and WhatsApp. Re-linking the submitter on `d5c7b51e` and `f8676a50` would have credited them as an author of a thesis written by `سامي إدريس علي حميدي`. And on `c71a48b9` the present state is exactly what today's fixed code produces, so "repairing" it would make the record diverge from the code. `BUG_HISTORY.md` #40.

**The nine "recoverable" papers.** All nine are byte-identical duplicates of documents that already extracted successfully — proven by joining `papers.file_path` to `storage.objects.metadata->>'size'`, which is necessary because Arabic filenames are sanitized to a bare UUID (#17). Retrying them would have spent free-tier quota to produce rows the database already holds. The tenth non-completed paper is the CV correctly classified `not_research`, deliberately not re-claimable. All are **superseded, not lost**. `BUG_HISTORY.md` #41.

**Final verification (live, 2026-09-21):**

```
papers                        32   (22 completed, 7 failed, 3 pending)
stuck in processing            0
researchers                   40
orphan researchers             0
author links                  37
papers missing submitter row   0
dangling author links          0
confirmed papers whose
  submitter is not an author   3   <- correct, see #40
```

### What Phase 1 does NOT include

Closure means the submission → extraction → confirmation pipeline is verified working, not that everything is done. Explicitly still open: bug N, and everything in `PHASE_2_PLAN.md`. (Bug Q and the nine "recoverable" papers were both audited on 2026-09-21 and both needed no action — see "Phase 1 data cleanup" below.)

---

## Deployment state (historical, 2026-09-20; superseded by "Status as of 2026-09-26" above)

**Production now serves `4c2f9755` (PR #4, merged 2026-09-20).** Deployment `dpl_4mPPSz2t` is READY on the production alias.

**Important for reading everything below:** the audit that produced these findings was carried out while production still served `83a56e59` (PR #3), because PR #4 had never been merged. So a finding marked "verified in production" was verified against `83a56e59` unless it says otherwise, and the fixes merged in PR #4 are **deployed but not yet exercised by a real submission**. The first real submission after this deploy is the evidence that closes them.

**Migration `0008` (`papers.extraction_started_at`) was applied to the production database before the code that writes it.** The code is now live, so the gap is closed. No existing row carries a claim timestamp yet (verified: 0 of 10), which is expected — the column is populated on the next claim.

## Measured stage timings (2026-09-20)

Server-side, `papers.created_at` → first `ai_generations` row, all ten submissions to date: **5.2, 8.8, 13.1, 14.2, 15.2, 16.1, 17.1, 23.4, 23.8, 32.0 seconds** (median ~16s). Pure Gemini time, from the merged-row notes: 3.0–29.3s.

**No run has ever approached the ~6 minutes reported.** The gap was never in the extraction. It came from a stuck `processing` paper looping through a 2-minute poll and a reload-based "retry" that could not restart anything (bug J, now closed), on top of an upload stage nothing had ever measured. Client-side stage timings now land in the function log via `/api/timing`.

Vercel runtime logs for the relevant window are **not recoverable** — the logs API returns `ExceedsBillingLimitError` on this plan's retention. Per-request durations for those submissions are gone; the timings above come from database timestamps.

## Production status (live snapshot, 2026-09-20)

- **8 total papers**: 6 `completed`, 1 `failed` (a CV, correctly classified `not_research`), 1 back at `pending` (`bb6db427`, the paper stranded by bug K — reset after the fix deployed, awaiting a visit to its confirmation link to re-trigger).
- **The K/L fix is confirmed working on real data.** Paper `d5c7b51e`, submitted after the deploy, is the same Arabic thesis that stranded `bb6db427`. It completed, and `year` was written as **2019** from the cover page's `٢٠١٩م` — the exact value that previously rejected the whole UPDATE.
- **Two completed papers have `title_ar` populated** from real Arabic documents.
- **One paper carries a typed placeholder as its title.** `d5c7b51e`'s `title` is the literal sentence `"No title appeared for this research"`, typed by the submitter because the confirmation form would not let them leave an English title empty (bug #20, now fixed). It is confirmed submitter data, so it is theirs to correct — the screen now shows the Arabic title beside it.
- Documents covered so far: English thesis (PDF and DOCX), an Arabic-named file, an Arabic-content research report, an Arabic thesis, and a CV correctly rejected as `not_research`.

## Confirmed working on the rebuilt database

- **Schema rebuild is correct.** All 6 tables present with RLS enabled; all 4 RPCs present; the three `SECURITY DEFINER` functions all carry `search_path = public, extensions`, with pgcrypto confirmed installed in `extensions` — `BUG_HISTORY.md` #1 is structurally prevented, not merely absent.
- **Storage bucket correct.** `papers`: private, 20 MB limit, PDF + DOCX mime types only.
- **End-to-end submission works** for English PDF and DOCX, and for Arabic documents: upload → `submit_paper` → `/api/extract` → two-pass extraction → `completed`, correctly classified, confirmation writing researchers back.
- **Arabic extraction is production-proven.** A real Arabic thesis returned `title_ar`, `abstract_ar`, `university` (`جامعة النيلين`) and `degree_type` (`الماجستير في الاقتصاد`) correctly from a live Gemini call.
- **The `partial` resilience path works.** First-ever `partial` outcome occurred 2026-09-19: pass 1 succeeded, pass 2 hit a Gemini 429, pass 1's result was preserved unmerged and `pass2Failure` recorded — exactly as `BUG_HISTORY.md` #10 specifies.
- **`maxDuration = 300` is deployed** (merged in #1 as `5b28d1e8`). The exact configured value has not been read back from a function-config endpoint — no available tooling exposes one — but the deployment is healthy and no extraction has been cut short.

## Open bugs

| # | Symptom | Evidence | Status |
|---|---|---|---|
| F | No tool reads Vercel environment variables remotely | Re-confirmed 2026-09-18 with live Vercel access (`get_project`, `list_deployments`, `get_deployment` — none expose env vars). | **Open, structural.** Check the dashboard directly. |
| O | ~~`confirm_researcher_metadata` NULLS a year it doesn't like~~ | Was real: the live body had an explicit `else null`, so `'٢٠١٩'`, `'۲۰۱۹'` and `'٢٠١٩م'` all erased a year the submitter had just confirmed. | **CLOSED 2026-09-21.** Migration `0010` applied to production. A new `normalize_year_text()` matches `lib/extraction/applyResult.js` `normalizeYear` exactly (Arabic-Indic folding, 1900–2100, exactly one in-range year), and an unparseable year now KEEPS the existing value. Verified against the live function on all 14 forms. |
| Q | ~~Confirming a paper detaches its submitter~~ | Audited against production 2026-09-21. The forward fix (`BUG_HISTORY.md` #33) is deployed and proven. The "damage" was **misdescribed by me**: there are **zero** orphan researcher rows, the eight email-less rows are legitimate extracted co-authors, and `papers.submitted_by` was never touched — all three submitter rows still exist with their email and WhatsApp intact. | **CLOSED 2026-09-21, no repair needed.** Re-linking would have fabricated authorship on two papers. `BUG_HISTORY.md` #40. |
| P | ~~Preview deployments write to the production database~~ | Was real and confirmed by timestamp correlation: two production papers (`0906ebe0`, `f8676a50`) were written by preview deployments. | **CLOSED 2026-09-21.** Both halves fixed: extraction is blocked on preview in code (`BUG_HISTORY.md` #30), and `SUPABASE_SERVICE_ROLE_KEY` / `GEMINI_API_KEY` now target `production` only — verified against the Vercel API. |
| N | ~~`not_research` path never sets `failure_code`~~ | `app/api/extract/route.js` sets `extraction_status='failed'` and `document_type='not_research'` but leaves `failure_code` null, contradicting `CLAUDE_CODE_HANDOVER.md` §4, which lists `not_research` as a valid value. Live evidence: the CV submitted 2026-09-19 has `failure_code: null`. | **CLOSED 2026-12-12 on release** (PR 59, production deploy `1aaaba3`). Both permanent rejections (`not_research`, `unsupported_file_type`) now write their `failure_code`; neither is a transient code, so neither becomes re-claimable. Existing rows are left as they are (no data repair). Covered by `scripts/test-extraction-mode.js`. |

## Items closed

**Closed 2026-09-18**

- **D** — GitHub MCP connectivity. Worked across every session since 2026-09-15.
- **E** — Vercel project ambiguity. Fully closed: the two stray projects were deleted, and `research-platform-5zpu`'s Production Branch setting was confirmed correct by observing a `production`-target deploy fire from a `research-platform` push.
- **A** — typed `failure_code`, closed by real production evidence (above).
- **`BUG_HISTORY.md` #17** — Arabic/non-ASCII filenames failed to upload silently. Fixed in `components/SubmissionForm.jsx`.

**Closed 2026-09-20**

- **#36** — a Gemini 503 outage was reported to submitters as "we couldn't read this document", after a retry ladder too short to clear a demand spike, with no way to retry afterwards. 503 now gets two escalating retries; transient failures get their own honest screen and a working Try again; a transiently-failed paper is re-claimable after a 30s cooldown.

- **M** — the 429 retry ignored the server-stated delay. Split from 503, honours `Retry-After` → `RetryInfo` → message text, caps at 30s, never retries a 429 on pass 2, never retries blind. `BUG_HISTORY.md` #29. *Proven against the recorded production error body; not reproducible live without deliberately exhausting quota.*
- **#31** — a run that extracted nothing was stored identically to one that found everything (`bdc6d112`: 2 passes, 0/10 fields, `completed`). Field yield is now recorded and zero-yield runs are logged.
- **#32** — a stuck paper had no automatic recovery, only a button. The confirmation page now re-triggers periodically and the server decides staleness. Also fixed a latent flaw in the reclaim's own compare-and-swap.

- **J** — a stalled extraction had no recovery path. A paper in `processing` whose claim is older than 360s (strictly above the 300s function ceiling) can now be claimed again, and "Try again" restarts extraction instead of reloading the page. `BUG_HISTORY.md` #27. **Migration 0008 applied to production.**
- **#28** — nothing measured the stages the submitter actually experiences. The upload was entirely invisible because the first server timestamp is written after it completes. Eight client-side stages now reported to `/api/timing`.

- **#24** — an inline validation message rendered `\u2019` as literal text (JSX text node vs. string literal).
- **#25** — the confirmation screen showed two title boxes (and two abstract boxes) for a paper written in one language. Now only the languages the paper actually has; a lone fallback box routes typed text to the right column by script.
- **#26** — the country picker was a native `<select>`, unsearchable and unstyleable across 245 entries. Replaced with an ARIA combobox with search.

- **#20** — the confirmation screen never rendered `title_ar`/`abstract_ar` and hard-required an English title. Root cause of the reported "Arabic title extraction failed", which was not an extraction failure at all. Frontend-only fix; no migration.
- **#21** — pass 2 burned a paid Gemini call re-confirming an absent English title on Arabic-only papers.
- **#22** — WhatsApp numbers had no validation before the upload, and were stored as typed.
- **#23** — no country picker existed; the dial code was a placeholder hint.
- **G** — WhatsApp field was plain text rather than a proper picker (carried from `CLAUDE_CODE_HANDOVER.md` §8 item 9). Closed by #22/#23.

**Closed 2026-09-19**

- **B** — missing `maxDuration` / stuck-`processing` risk. `export const maxDuration = 300` merged in PR #1 (`5b28d1e8`) and deployed; see the caveat under "Confirmed working" about reading the value back.
- **H** — `title_ar` / `abstract_ar` pipeline inconsistency. Closed by production evidence, not by inspection: a real Arabic thesis returned `title_ar` and `abstract_ar` and both were written to `papers`. The prompt now states both JSON keys explicitly (`BUG_HISTORY.md` #15's rule).
- **K** — year coercion stranding an extraction. Fixed; `BUG_HISTORY.md` #18.
- **L** — unchecked `papers` updates swallowing write errors. Fixed; `BUG_HISTORY.md` #19.

## Known upstream condition

**Free-tier Gemini quota is the platform's one hard external dependency.** On 2026-09-20 `gemini-3.6-flash` returned HTTP 503 "experiencing high demand"; on 2026-09-21 the same model exhausted its free quota outright (5/5 RPM, 35/35 RPD) and failed six consecutive submissions. Production now runs **`gemini-3.5-flash-lite`** (15 RPM / 500 RPD free), which closed the outage immediately — five for five afterwards. This is capacity and quota on Google's side, not a defect here or in the documents. The system's *response* to it is now correct (`BUG_HISTORY.md` #29, #36, #37): 503 gets an escalating retry ladder, a 429 honours the server-stated delay, and a transient failure gets an honest screen with a working Try again. The condition itself will recur and cannot be fixed from here. If 500/day stops being enough, the options are a fallback model or a paid tier — both cost money and are the owner's call.

## Recommendations needing an owner decision

1. ~~**Remove `SUPABASE_SERVICE_ROLE_KEY` and `GEMINI_API_KEY` from the `preview` target in Vercel.**~~ **Done by the owner, 2026-09-21**, and verified against the Vercel API. Both now target `production` only. Note the side effect: the `development` target lost them too, so local `npm run dev` needs a git-ignored `.env.local`.
2. **Create a second Supabase project for preview.** The free tier allows two. This is the real fix, and it also removes the "test submissions land in the real papers table" problem. Costs setup time, not money.
3. **A distinct `extraction_status` for a zero-yield run.** More honest than `completed`, but touches the status CHECK constraint, both RPCs, and the confirmation UI's branching — medium risk, deferred deliberately (`BUG_HISTORY.md` #31).
4. ~~**Bug O**~~ **Closed 2026-09-21** by migration `0010`. No decision left to make.
5. ~~**Repair the three detached papers.**~~ **Audited 2026-09-21 — no repair needed, and the earlier description of this item was wrong.** See `BUG_HISTORY.md` #40.

## Technical debt

- ~~No CI wired to the test scripts.~~ **Done 2026-09-21**: `.github/workflows/checks.yml` runs `npm ci`, lint, build and all seven runnable suites on every push and pull request, each suite as its own named step. `npm test` runs the same set locally. `test-docx-extraction.js` is deliberately excluded — it requires a real `.docx` path as an argument and there is no fixture in the repo, so it cannot run unattended.
- ~~`lib/extraction/keywordScan.js` has no markers for `year`~~ **Reassessed and fixed 2026-12-13.** The real gap was worse than wasteful: when `year` was missing together with a field that did match (for example `supervisor_name`), pass 2 received only the other field's excerpt and never saw the cover page, so the year could not be recovered. Every unmatched field now gets the start of the document within the same 12,000-character budget. Year markers were deliberately not added: date labels recur throughout a body and the first hit is usually a data year. Covered by `scripts/test-keyword-scan.js`.
- **No component-level test harness.** The Playwright browser checks in CI (`scripts/browser-knowledge.cjs`, `scripts/browser-phase4.cjs`) render real pages in English and Arabic against a mock database, but none of them drives `CountrySelect` with the keyboard or pointer, so that behaviour is still reasoned from the ARIA pattern rather than verified. Exercise it by hand on a preview, or add it to the browser checks. (Corrected 2026-12-17: this item was listed twice; the old note about the confirmation poll is obsolete because bug J is closed.)
- ~~`README.md` describes the project as "Step 2" and points to a nonexistent `DEPLOYMENT_GUIDE.md`~~ **Fixed 2026-09-26** (Phase 3 M0): `README.md` rewritten as a short pointer to the current docs.
- ~~Stale `gemini-3.6-flash` defaults~~ **Done** (checked 2026-12-17): the code default in `lib/ai/providers/gemini.js` and the `GEMINI_MODEL` comment in `.env.local.example` both say `gemini-3.5-flash-lite`, matching production.
- `methodology`/`keywords`/`themes` columns remain in `papers`, unused since extraction scope was simplified — intentionally dead, documented, leave alone.
- `supabase/functions/*.sql` mirrors `schema.sql` with nothing enforcing they stay in sync.
- Preview deployments write into the **same** database as production (only one Supabase project exists). An accepted near-zero-budget tradeoff; be aware test submissions from preview branches land in the real `papers` table.

## Next recommended priorities (historical, 2026-09-21)

> Superseded. Phase 2 was delivered as the design-system and UX milestones in the "Phase 2 closure" table above. Items 1 and 2 below are still open and are carried in `PHASE_3_PLAN.md` §4. The next work is `PHASE_3_PLAN.md` M1.

1. ~~**Bug N**~~ — closed 2026-12-12 (PR 59).
2. ~~**Update the two stale `gemini-3.6-flash` defaults**~~ — done; both say `gemini-3.5-flash-lite`.
3. **Watch `/api/timing` output on the next few real submissions.** Still new and lightly exercised; the upload stage in particular has little data.
4. Only after the above: resume roadmap work. Per `PHASE_2_PLAN.md` the recommended first feature is the landing page / design system, the phone input redesign having been completed early.
