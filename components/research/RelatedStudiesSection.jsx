import RelatedStudies from './RelatedStudies'
import { loadRelated } from '../../lib/public/relatedStudies'
import { publicClient } from '../../lib/public/pageData'

// Streamed separately so catalogue searches never hold up the paper itself.
export default async function RelatedStudiesSection({ record }) {
  let result
  try {
    result = await loadRelated(publicClient(), record)
  } catch {
    return null
  }
  return <RelatedStudies items={result.items} unavailable={result.unavailable} />
}
