// The picture at the top of a study card: its chosen photograph, or else its
// subject drawing. Both end in the same two streams, running side by side
// without mixing as the White and Blue Nile do at Khartoum, so every card
// reads as one set. Decoration only: the title says what the study is, so
// nothing here is announced to screen readers and nothing shows a finding.
import TopicArt from './TopicArt'
import { topicArtFor } from '../../lib/public/topicArt'
import { studyPhotoFor } from '../../lib/public/studyPhotos'
import styles from './cardArt.module.css'

export default function CardArt({ study, className }) {
  const photo = studyPhotoFor(study)
  return (
    <div className={className ? `${styles.art} ${className}` : styles.art} aria-hidden="true">
      <div className={styles.picture}>
        {photo
          // Pre-sized and compressed by scripts/card-art, so next/image would add nothing.
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={`${photo.file}-1200.webp`} srcSet={`${photo.file}-720.webp 720w, ${photo.file}-1200.webp 1200w`} sizes="(min-width: 60rem) 22rem, 92vw" width="1200" height="500" alt="" loading="lazy" decoding="async" />
          : <TopicArt topic={topicArtFor(study)} />}
      </div>
      <svg className={styles.streams} viewBox="0 0 360 24" preserveAspectRatio="none" focusable="false">
        <path className={styles.bank} d="M0 17C60 9 120 25 180 18S300 9 360 15V24H0z" />
        <path className={styles.gold} d="M0 14C60 6 120 22 180 15S300 6 360 12" vectorEffect="non-scaling-stroke" />
        <path className={styles.mist} d="M0 9C60 2 120 16 180 10S300 2 360 7" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  )
}
