// lib/public/articlePhoto.js
//
// The photograph at the top of a study's article. A picture chosen by hand for
// the study comes first (studyPhotos.js), then the one for its subject, the
// same as on its link preview (sharePhotos.js), and for a subject with none,
// Khartoum's two rivers, which claim nothing about the study. No study is left
// waiting for someone to pick a picture. Plain CommonJS so it can be tested
// without Next.js.

const { studyPhotoFor } = require('./studyPhotos')
const { PHOTOS, sharePhotoFor } = require('./sharePhotos')

function articlePhotoFor(study = {}) {
  const own = studyPhotoFor(study)
  if (own) {
    return {
      src: `${own.file}-1200.webp`, srcSet: `${own.file}-720.webp 720w, ${own.file}-1200.webp 1200w`,
      width: 1200, height: 500, wide: null, caption: own.credit, source: own.source,
    }
  }
  const name = sharePhotoFor(study) || 'nile'
  const photo = PHOTOS[name]
  return { src: `/article-art/${name}.webp`, width: 828, height: 345, wide: `/article-art/${name}-wide.webp`, caption: photo.caption, source: photo.source }
}

module.exports = { articlePhotoFor }
