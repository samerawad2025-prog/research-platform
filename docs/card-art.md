# Pictures on the study cards

The cards under "Recently added" on the home page each carry a picture.

## Which picture a study gets

1. A photograph chosen by hand for that study (`lib/public/studyPhotos.js`, keyed by public id).
2. Otherwise the drawing for its subject, picked from words in the title in English or Arabic
   (`lib/public/topicArt.js`; drawings in `components/research/TopicArt.jsx`).
3. Otherwise the drawing of the two Niles meeting, which claims nothing about the subject.

A new study gets a drawing on its own. A photograph is only added by a person, after looking at it.

## The shared look

- Photographs are cropped to 12:5 and mapped onto the platform's inks (navy, river teal, sand
  gold, paper), keeping a little of the true colour (`scripts/card-art/grade.py`).
- Every picture, photograph or drawing, ends in the same two streams
  (`components/research/CardArt.jsx`).

## Adding a photograph

- Use a freely licensed picture: public domain, CC0, the Unsplash or Pexels licence, or CC BY
  with its credit. Record the source page.
- Choose a picture of the study's subject or place. No recognisable people, no company names
  or logos, no university crest.
- Do not take pictures out of a study's file without the author's written permission. The
  submission agreement covers publishing the document, not reusing its pictures elsewhere.
- Run `python3 scripts/card-art/grade.py SOURCE public/research-art/NAME`, add the entry to
  `studyPhotos.js` with a credit in both languages, and run `node scripts/test-topic-art.js`.

## Sources in use

| File | Picture | Source and licence |
|---|---|---|
| `khartoum-nile` | Khartoum from the Nile | [Mohammed Mojahed on Unsplash](https://unsplash.com/photos/a-building-with-a-dome-on-top-DXTYGeE1l7M), Unsplash Licence |
| `africa-night` | Africa at night | [NASA Earth Observatory, Black Marble 2016](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps), NASA imagery, credit requested; drawn as a globe by `scripts/card-art/globe.py` |

The drawings are original to this project.

## Link previews

What WhatsApp and other services show for a shared link. They do not use the pictures
above.

- The home, submission and library pages, and every other page without a picture of its own:
  one picture, `public/share/home.jpg`, drawn by `NODE_PATH=... node scripts/share-art/render.cjs`
  (needs Playwright). The founder chose it from three designs on 1 January 2027 ("The two
  rivers"): the White and Blue Niles meeting, drawn large on navy, with the platform's English
  name small in the lower left, in IBM Plex Sans Arabic. The river lines are
  `lib/public/riverMark.js` and the name is `OFFICIAL_NAMES.en` in `lib/public/shareCard.js`.
  No photograph, no slogan and one language, because link services send no language cookie
  and so read the English page. Keep no frame, because WhatsApp trims a few pixels. When it
  shows the picture small it keeps the middle square, which holds the rivers and none of the
  name. Then put the printed `SHARE_VERSION` in `lib/seo.js`; `node scripts/test-invite.js`
  checks it.
- A study: drawn on request at `/research/<id>/share.jpg` with its type, year, institution,
  title and authors (`lib/public/shareCard.js`, `lib/public/ogDraw.jsx`). With a photograph of
  its subject, the card shows it with its caption and credit, like a figure in a journal, then
  the record with whether the full text is there (STIX Two and Noto Naskh Arabic titles,
  Source Sans 3 details). A subject without a photograph gets a navy band with the platform's
  name and the two Niles, in the language of the record's main title, then the record set from
  the foot of the card in IBM Plex Sans Arabic. Raise `CARD_DESIGN` when the drawing changes.
  It is sent as JPEG (through `sharp`) because a photograph in PNG passes WhatsApp's 600 KB
  limit.

All fonts are under the SIL Open Font License (`assets/fonts/OFL*.txt`).

### Preview photographs

A study's photograph follows its subject (`lib/public/sharePhotos.js`). The founder's rule
(31 December 2026): pictures carry Sudan or research, never generic stock photography. The
files are `assets/share-photos/*.jpg`, cut by `scripts/share-art/photos.py`. The only changes
are the crop and, on hazy pictures, a little contrast. Each caption names the author and
licence.

The rules above apply (no recognisable people, no logos, no crest), with one addition: CC BY-SA
photographs are allowed here. The credit and licence are drawn on the picture, and the cropped
photograph stays under that licence for anyone who reuses it.

| File | Picture | Source, author and licence |
|---|---|---|
| `finance` | The Bank of Sudan on a one-pound note, 1987 (insurance, finance) | [Sudan 1 pound 1987 reverse](https://commons.wikimedia.org/wiki/File:Sudan_1_pound_1987_reverse.jpg), Bank of Sudan, public domain |
| `port` | Port Sudan harbour, 2008 (African economies) | [PortSudan center harbour](https://commons.wikimedia.org/wiki/File:PortSudan_center_harbour.jpg), Bertramz, CC BY 3.0 |
| `lab` | A research laboratory in Khartoum, about 1920 (health) | [Wellcome V0029341](https://commons.wikimedia.org/wiki/File:Wellcome_Tropical_Research_Laboratories,_Khartoum;_main_labo_Wellcome_V0029341.jpg), Wellcome Collection, CC BY 4.0 |
| `fields` | Irrigated crop basins in Sudan, 2026 (agriculture) | [Commons file](https://commons.wikimedia.org/wiki/File:Organized_green_crop_basins_under_sunlight_Sudan.jpg), Hosam Badraldin, CC BY-SA 4.0 |
| `nile` | The two Niles at Khartoum, 7 April 2005 (environment) | [iss010e23451](https://images.nasa.gov/details/iss010e23451), NASA, International Space Station |
| `dam` | Merowe Dam, 2008 (energy, engineering) | [Merowedam](https://commons.wikimedia.org/wiki/File:Merowedam.jpg), Sudani, public domain |
| `night` | Khartoum at night from orbit, 2020 (computing) | [iss064e004061](https://images.nasa.gov/details/iss064e004061), NASA, International Space Station |
| `palace` | The Palace from across the Blue Nile, 1936 (law) | [Commons file](https://commons.wikimedia.org/wiki/File:Sudan_Khartoum_Palace_from_across_Blue_Nile_1936.jpg), Matson Photo Service (Library of Congress), public domain |
| `classroom` | A repaired classroom, Sudan, 2016 (education) | [Classroom, before and after](https://commons.wikimedia.org/wiki/File:Classroom,_before_and_after,_in_Sudan.jpg), Mohamed Elnourani, CC BY-SA 4.0 |
| `brickyard` | Brickworks on Tuti Island, Khartoum, 2016 (industry) | [BrickMaking Tuti Island](https://commons.wikimedia.org/wiki/File:BrickMaking-TutiIslandKhartoumSudan_RomanDeckert07022016-02.jpg), Roman Deckert, CC BY-SA 4.0 |

NASA's pictures are generally free of copyright and ask to be credited; they may not be
used to suggest that NASA endorses anything, and its logo is not used here.

The Wellcome photograph is the CC BY 4.0 copy that Wellcome released to Wikimedia Commons.
Wellcome's catalogue now marks the same picture "in copyright"; a Creative Commons licence
already granted cannot be withdrawn, and the picture is about a century old.

### The picture on an article

A study page with a published article shows a photograph above it (`lib/public/articlePhoto.js`):
the one chosen by hand for the study, else the subject photograph in the table above, else the
two Niles (`nile`). Study pages without an article show no picture.

`scripts/share-art/article_photos.py` makes the web copies in `public/article-art/` from
`assets/share-photos/`: the whole picture for wide screens and its middle at 12:5 for phones.
Run it after changing a subject photograph. The crop is the only change. The page prints the
caption, author and licence under the picture and links to the source; a CC BY-SA copy stays
under that licence.
