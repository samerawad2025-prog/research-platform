# Article identity and reader feedback

The plain-language article on a study page: how it is written, how it looks, what is
counted, and how the counts change the next draft. The founder chose the "photo page"
design on 1 January 2027 from three drawn options, as a first version to improve later.

The article is drafted from the approved public title and abstract only, each paragraph is
tied to a sentence of the abstract, and an administrator reads and publishes it. Nothing
here changes that.

## Who it is for

A curious adult who is not a specialist, often on a phone, who arrived from a shared link.
After reading they should know what the study asked, how it looked, what it reports, why
it matters, and what it does not show.

## Writing rules

The drafting instruction is `articleBrief()` in `lib/knowledge/gemini.js`; the editor's
warnings are `checkArticle()` in `lib/public/articleFormat.js`. In short:

- Headline: the finding or proposal as a plain statement, at most 12 words. No question, no colon.
- Standfirst: at most 40 words, opening with the most concrete fact.
- Sections, only those the abstract supports: Why it matters, How it was studied, What the
  study found, What it proposes, What it recommends, What the study does not show.
- Closing line ("If you remember one thing"): one sentence of at most 25 words.
- Sentences usually under 20 words and never over 30. At most three to a paragraph.
- Everyday words. A study's own term is explained first, then named once.
- Numbers exactly as the abstract states them, digits 0-9 in both languages.
- "Found" only for a reported result, "proposes" and "recommends" otherwise.
- No rhetorical openings, invented scenes, long dashes, exclamation marks, sensational or
  stock words. Arabic is written as modern Arabic, not translated English.

The choices rest on published findings: jargon lowers interest even when it is defined
(Shulman and others, 2020); stating a study's limits in a release did not reduce its uptake
(Adams and others, 2019); headlines that ask a question tested worse than statements
(Engaging News Project). They are a starting point, and the counts below are how they get
corrected with this site's own readers.

## Text format

An article stays plain text in `article_versions`, so an editor can change any word. Three
marks are understood by `parseArticle()`:

| Mark | Meaning |
|---|---|
| `## Heading` | a section heading |
| `== value \| caption` | the one key figure, dropped at drafting if its number is not in its quote |
| first paragraph of a sectioned article | the standfirst |

The paragraph under the takeaway heading is the closing line. Articles published before
this have no marks and show as plain paragraphs until regenerated and published again.
Readers of the published article get `version`, `headline`, `headline_ar`, `body_en`,
`body_ar` and `evidence` from the `knowledge_article` function.

## Look

In order: the photograph with its caption and credit, reading time (238 words a minute in
English, 170 in Arabic), headline, standfirst, sections, the key figure as a pull line,
the closing line on a navy block, the note on how the article was made, the link to the
original research, "Was this clear?", and one further study to read.

- Headline and headings: the reader's own system face in English, IBM Plex Sans Arabic in
  Arabic, weight 600, in `--identity-navy-deep` (#0e2333). Reading text the same face.
- Pull line: STIX Two Text 600, Noto Naskh Arabic 700 in Arabic, the number in
  `--accent-strong` (#175a62).
- Closing block: white on #0e2333 with a gold label (`--identity-gold-bright`, #d4a75c).
- A thin two-strand line (the two Niles) across the top of the window shows how far the
  reader is. A quotation mark beside a paragraph opens the abstract sentence behind it.

Styles: `components/research/article.module.css`. The editor's preview uses the same
components.

## Photographs

`lib/public/articlePhoto.js` picks, in order: a picture chosen by hand for the study
(`studyPhotos.js`), the picture for its subject (`sharePhotos.js`, the same one as its link
preview), or the two Niles from orbit. No study waits for a picture. Nothing about the
picture is stored in the database. The caption begins "Illustrative photo" and credits the
author and licence; the picture is never evidence from the study. Sources and terms:
`docs/card-art.md`.

## Sharing

The link preview of a study with an article uses the article's headline and standfirst
with the study's picture. The browser tab, canonical address and citation tags keep the
study's own title. Share buttons add `?via=` to the link: `wa`, `li`, `tg`, `fb`, `x`,
`copy`, `share`, `mail`, `qr`, `dept-<name>`. A tag beginning `li-` also counts as
LinkedIn.

## What is counted

Totals only, per article version, language and kind of arrival (`article_stats`,
migration 0026). No cookie identifies a reader and no typed text is kept. One count of each
kind per visitor per day.

- Reading: seen (on screen 3 seconds), half, finished (end reached and at least 40% of the
  expected time, never under 10 seconds), opened the abstract, opened a quotation.
- Going on: to the study, share, submit, next study.
- "Was this clear?": yes, partly, no, and for partly or no: hard words, too long, the
  finding was unclear, wanted more detail.
- Arrival: whatsapp, linkedin, social, link, invitation, search, internal, direct, other.

The kind of arrival is kept, not the individual tag, so two LinkedIn posts for one study
are counted together.

## How the counts become advice

`lib/admin/articleInsights.js`, shown to administrators at `/admin/insights`.

- Each rate is a Beta estimate that starts from the average of all articles (worth 10
  readers) and moves with the article's own counts, shown with an 80% range.
- Nothing is judged before 30 readers, or 10 answers.
- A step is weak only when there is at least an 80% chance its true rate is under target:
  halfway 60%, finished 60% of those, went on 15%, "yes, clear" 70%. The targets are
  starting points to revise with data.
- A new version is called better or worse than the last only at 90% probability. Readers
  are not split at random, so this is a signal, not proof.
- Recurring problems are passed into new drafts as fixed sentences (`GUIDANCE`), never as
  reader text. The editor still reads and publishes every draft.

With today's handful of readers the page will mostly say it is still collecting.
