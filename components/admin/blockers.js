// What stands between a submission and approval, in words. The database gives
// codes; `r` is the review wording, `sep` the list separator of the language.
export function blockerText(r, failure, sep = ', ') {
  const fn = r.blockers[failure.code]
  if (typeof fn !== 'function') return fn || failure.code
  const detail = failure.detail
  return fn(
    failure.code === 'institution_not_eligible' ? detail
      : failure.code === 'blocking_issue_open' ? Number(detail)
        : Array.isArray(detail) ? detail.map((x) => r.missing[x] || r.problems[x] || x).join(sep).replace(/\.+$/, '')
          : detail,
  )
}
