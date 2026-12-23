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
