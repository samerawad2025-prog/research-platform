// The picture at the top of an article (lib/public/articlePhoto.js), with its
// caption and credit. The caption says it only illustrates the subject, so it
// is not read as evidence from the study. Its size is fixed before it loads,
// so the text under it does not move.

import { articlePhotoFor } from '../../lib/public/articlePhoto'
import s from './article.module.css'

export default function ArticlePhoto({ t, study, locale }) {
  const photo = articlePhotoFor(study)
  return <figure className={s.photo}>
    <picture>
      {photo.wide && <source media="(min-width: 48rem)" srcSet={photo.wide} width="1200" height="345" />}
      {/* Pre-sized and compressed by scripts/, so next/image would add nothing. */}
      <img src={photo.src} srcSet={photo.srcSet} sizes={photo.srcSet ? '(min-width: 48rem) 48rem, 100vw' : undefined}
        width={photo.width} height={photo.height} alt="" decoding="async" />
    </picture>
    <figcaption><a href={photo.source} target="_blank" rel="noopener noreferrer"><span>{t.photoIllustrates}</span> <bdi>{photo.caption[locale]}</bdi></a></figcaption>
  </figure>
}
