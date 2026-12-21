# Launch kit

Prepared 16 December 2026 for the launch week. **Everything here is a draft for the founder to use personally. Nothing has been sent or posted.** Personal invitations to authors and supervisors are in `docs/pilot-invitations.md`; how to run the pilot is in `docs/pilot-kit.md`.

Production address: https://research-platform-5zpu.vercel.app (a custom domain is a separate founder decision).

Features marked *(after merge)* are in open pull requests. Show or mention them only once they are live.

## 1. Demo script (about 3 minutes)

Use a phone in portrait for the demo: most readers and authors will arrive from WhatsApp. Switch to Arabic once, halfway, to show that the whole site follows.

| Time | Show | Say |
|---|---|---|
| 0:00 | Home page | "Sudanese research is hard to find outside the library that holds it. This platform gives each study a permanent public page, in English and Arabic." |
| 0:20 | Home: live counts and "Why submit" *(after merge)* | "These counts are live, from public records only. Nothing is estimated." |
| 0:35 | Browse research, then one study | "Every page shows the confirmed authors, the abstract and the full text where the author allowed it." |
| 0:55 | Cite this research | "A ready citation in common styles, plus files for Zotero, Mendeley, EndNote and LaTeX. The pages carry Google Scholar tags." |
| 1:15 | Related studies and "What the authors leave open" *(after merge)* | "Related studies are found by shared words, not by AI, and the page says why. The limitations the authors state are quoted exactly, which is a good starting point for a student's next question." |
| 1:35 | Ask the AI reader a question | "The AI reader answers only from the approved abstract and quotes the exact words it relies on. Authors choose whether it is used at all." |
| 1:55 | Compare two studies | "Two studies side by side: aim, method, sample, findings and limits, quoted from each abstract." |
| 2:15 | Switch to العربية | "The whole interface follows the reader's language." |
| 2:25 | Share row and deposit record *(after merge)* | "Authors can share their study on WhatsApp or LinkedIn with a proper preview card, and print a deposit record with a QR code." |
| 2:40 | Submit research | "Submitting takes a PDF or DOCX. The platform reads the title, authors and abstract; the author checks and confirms. It is free and needs no account. Each record is reviewed before it appears." |

Before a live demo:
- Open the site once beforehand to warm it up. The first request after a quiet period takes about 1.2 to 1.5 seconds; warm pages answer in about 0.3 seconds.
- Do not submit a paper on screen, and do not create test papers in Production (pilot kit rule). Show the submit page and describe the steps, or use a screen recording.
- The AI reader spends a small daily quota (50 questions a day across the site). One question in a demo is enough.

## 2. Public announcement drafts

Short enough for a WhatsApp status or a LinkedIn post. Change "I" to "we" if posting for a team.

### English

> Sudanese research deserves to be found. I have been building the Sudanese Academic Research Platform: a free, bilingual home where University of Khartoum theses and papers get a permanent public page, a ready citation and Google Scholar indexing tags. Authors keep their copyright and choose what is public. Every record is reviewed before it appears.
>
> Browse: https://research-platform-5zpu.vercel.app/research
> Submit your own research: https://research-platform-5zpu.vercel.app/submit

### العربية

> البحث السوداني يستحق أن يُعثر عليه. أعمل على المنصة الأكاديمية للبحوث السودانية: مساحة مجانية ثنائية اللغة تمنح رسائل وأوراق جامعة الخرطوم صفحة عامة دائمة واستشهاداً جاهزاً ووسوماً تساعد Google Scholar على فهرستها. يحتفظ الباحثون بحقوقهم ويختارون ما يُنشر، ويُراجَع كل سجل قبل ظهوره.
>
> تصفّح البحوث: https://research-platform-5zpu.vercel.app/research
> قدّم بحثك: https://research-platform-5zpu.vercel.app/submit

### For an author whose study is already public

> **English:** "Your study is now public on the Sudanese Academic Research Platform: [link]. The page has a ready citation and a share button, so you can send it to colleagues or add it to your CV and LinkedIn."
>
> **العربية:** «أصبحت دراستك متاحة للعامة على المنصة الأكاديمية للبحوث السودانية: [الرابط]. تحتوي الصفحة على استشهاد جاهز وزر للمشاركة، فيمكنك إرسالها إلى زملائك أو إضافتها إلى سيرتك الذاتية وحسابك على LinkedIn.»

## 3. Note for a department or supervisor (many studies at once)

> **English:** "Many of your department's theses are hard to find outside the library. If your graduates agree, each can submit a completed thesis in a few minutes; the platform reads the details, the author confirms them, and the record is reviewed before it is published. Authors keep their copyright and can ask to withdraw at any time. I would be glad to show you a three-minute demo."
>
> **العربية:** «يصعب العثور على كثير من رسائل قسمكم خارج المكتبة. إذا وافق الخريجون، يمكن لكل منهم تقديم رسالته المكتملة في دقائق؛ تقرأ المنصة البيانات، ويؤكدها الباحث، ثم يُراجَع السجل قبل نشره. يحتفظ الباحثون بحقوقهم، ويمكنهم طلب سحب السجل في أي وقت. يسعدني أن أعرض عليكم المنصة في ثلاث دقائق.»

Do not imply university endorsement. The platform is an independent initiative until an agreement says otherwise.

For a department that says yes, point it to `/departments`: what the department gets, a five-step deposit drive with each author's permission, and what the platform is not.

For a notice board or a group, print or send the bilingual one-page call for research at `/submit/flyer` (QR code to the submission page; "Save as PDF" in the print window gives a file to attach). The same page and the About page have "Share the call" links with a prefilled message.

## 4. Accessibility and speed audit (16 December 2026)

**Method**
- Pages checked:
  - home
  - catalogue
  - a real record page
  - a two-study comparison
  - question search
  - research directions
  - submit
  - an unknown record (404)
- Each page was checked in English and Arabic, at 390 and 1280 pixels.
- Build: local production build of `research-platform` at 81ed39f, serving the three real public records.
- The submit page was checked with the submission acceptance flow on, as in production. The older form (flow off) is not a production path and was not audited.
- Rule set: axe-core 4.14, covering WCAG 2.0, 2.1 and 2.2 A/AA plus best practice.
- Extra checks: horizontal overflow and target size.

**Found and fixed in this pull request**
- In English, the language button's accessible name did not contain its visible word, which affected all pages (axe "label-content-name-mismatch", rated serious). The Arabic name now contains «العربية» as a word.
- The country picker for a WhatsApp number showed "+249" but was named "Country: Sudan. Change" (same axe rule; found on the older submit form, and the production form uses the same picker in a later step). Its name now includes the dial code, in both languages.
- Several standalone links were 17 to 20 pixels tall, below the 24-pixel minimum of WCAG 2.2 (2.5.8):
  - the catalogue's question-search and directions shortcuts (now 44 pixels, like other touch controls)
  - breadcrumb links
  - "Open in the abstract"
  - "Open research page"
  - the comparison's "Choose different studies" (44 pixels)

**Clean**
- No other axe violations.
- No horizontal overflow on any page at 390 pixels.
- The unknown record answers 404.

**Speed**
- Local production build:
  - first contentful paint 50 to 110 milliseconds
  - home page about 200 KB compressed on first visit, including the shared JavaScript that later pages reuse
  - other pages 30 to 50 KB
  - submit page 130 KB (phone-number validation)
- Live site:
  - warm pages answer in 0.26 to 0.36 seconds
  - the first request after a quiet period takes 1.2 to 1.5 seconds (serverless cold start)
- No change is proposed; the cold start is the cost of the free tier.

**Combined rehearsal (16 December, 05:41 UTC).** PRs 71 to 76 were merged together locally, in order, on top of `research-platform`. The audit was then repeated with two extra pages, the deposit record and "Use this data", with share images enabled.
- axe found no violations on any of the 10 pages, in either language, at either width.
- Three standalone links were still under 24 pixels: the home page's "Browse the research" and the two deposit-record links. These were fixed in PRs 74 and 72.
- Unit tests, both browser runs and eslint pass on the combined build.
- Merging the PRs in order raises one real conflict. PR 71 adds a `shareUrl` prop to the record page and PR 75 adds a `related` prop. Keep both, with a single `RecordView` element and a single function signature. Every other conflict comes from two PRs adding entries at the same spot (status entries, CI steps, browser assertions, CSS rules), and the fix is to keep both sides.

Repeat the audit after the pull requests merge in production.
