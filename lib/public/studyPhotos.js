// lib/public/studyPhotos.js
//
// Photographs chosen by hand for particular public studies, keyed by the
// study's public id. Each is freely licensed, run through the shared grade
// (scripts/card-art/) and kept in public/research-art/. A study that is not
// listed here shows its subject drawing instead (topicArt.js). The pictures
// illustrate a subject; none comes from the study itself, and the page says
// so. Sources, licences and how to add one: docs/card-art.md.
// Plain CommonJS so it can be tested without Next.js.

const STUDY_PHOTOS = {
  // Insurance companies in Sudan: Khartoum seen from the Nile.
  k2yv2v9p69bn: {
    file: '/research-art/khartoum-nile',
    // Where the link preview crops it, 0 the top to 1 the bottom.
    focus: 0,
    credit: { en: 'Khartoum: Mohammed Mojahed, Unsplash', ar: 'الخرطوم: Mohammed Mojahed، Unsplash' },
    source: 'https://unsplash.com/photos/a-building-with-a-dome-on-top-DXTYGeE1l7M',
  },
  // Finance and technology in African economies: Africa's lights at night.
  '3tgtqz6e69bf': {
    file: '/research-art/africa-night',
    focus: 0.3,
    credit: { en: 'Africa at night: NASA Earth Observatory', ar: 'أفريقيا ليلاً: NASA Earth Observatory' },
    source: 'https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps',
  },
}

function studyPhotoFor(study = {}) {
  const id = study.public_id
  return id && Object.prototype.hasOwnProperty.call(STUDY_PHOTOS, id) ? STUDY_PHOTOS[id] : null
}

module.exports = { studyPhotoFor, STUDY_PHOTOS }
