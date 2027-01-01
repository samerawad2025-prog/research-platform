import RelatedStudies from './RelatedStudies'
import { loadRelatedFor } from '../../lib/public/pageData'

// Streamed separately so catalogue searches never hold up the paper itself.
export default async function RelatedStudiesSection({ record }) {
  let result
  try {
    result = await loadRelatedFor(record)
  } catch {
    return null
  }
  return <RelatedStudies items={result.items} unavailable={result.unavailable} />
}
