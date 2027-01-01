// The study offered at the end of an article: the closest related public
// study, or else the newest other one. Streamed, so the article never waits
// for it; nothing is shown when there is no other study.
import NextRead from './NextRead'
import { loadRelatedFor, publicClient } from '../../lib/public/pageData'
import { getCatalogue } from '../../lib/public/server'

export default async function NextReadSection({ record }) {
  let item = null
  try {
    const related = await loadRelatedFor(record)
    item = related?.items?.[0] || null
    if (!item) {
      const sb = publicClient()
      const page = sb && await getCatalogue(sb, { page: 1 }, 4)
      const other = page && !page.error && page.data.items.find((r) => r.public_id !== record.public_id)
      if (other) item = { publicId: other.public_id, title: other.title, titleAr: other.title_ar, year: other.year }
    }
  } catch { item = null }
  return item ? <NextRead item={{ publicId: item.publicId, title: item.title, titleAr: item.titleAr, year: item.year }} /> : null
}
