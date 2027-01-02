// lib/submission/resumableUpload.js
//
// A large file sent in pieces, so a dropped connection costs one piece and
// not the whole upload. This is the part of the tus protocol that Supabase
// Storage's signed resumable endpoint needs: create, ask how far it got,
// send the next piece. The same signed upload token as the single-request
// upload authorizes it; no sign-in and no new permission.
//
// `state` belongs to the accepted intent. It remembers the upload address,
// so pressing submit again carries on instead of starting over.

// Storage asks for exactly 6 MB pieces. Smaller files go in one request.
const PIECE_BYTES = 6 * 1024 * 1024
// Nothing moving for this long counts as a dropped connection.
const STALL_MS = 60_000
// Waits between attempts that make no headway, about two minutes in all.
const RETRY_DELAYS_MS = [1_000, 2_000, 4_000, 8_000, 15_000, 30_000, 30_000, 30_000]
// Worth another try: timeout, out-of-step offset, still locked by the
// request that dropped, too many requests, and server trouble.
const isTransient = (status) => status === 0 || status === 408 || status === 409 || status === 423 || status === 429 || status >= 500

// Wait, but not past the moment the browser says it is back online.
function pause(ms, target = globalThis.window) {
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer)
      target?.removeEventListener?.('online', done)
      resolve()
    }
    const timer = setTimeout(done, ms)
    target?.addEventListener?.('online', done)
  })
}

// One request. A network failure or a stall resolves with status 0.
function send(XHR, stallMs, method, url, headers, body, onSent) {
  return new Promise((resolve) => {
    const xhr = new XHR()
    let timer = null
    const settle = (status) => {
      clearTimeout(timer)
      resolve({ status, header: (name) => (status ? xhr.getResponseHeader(name) : null), text: status ? xhr.responseText || '' : '' })
    }
    const alive = () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        settle(0)
        xhr.abort()
      }, stallMs)
    }
    xhr.open(method, url)
    for (const [name, value] of Object.entries(headers)) xhr.setRequestHeader(name, value)
    if (onSent) xhr.upload.onprogress = (e) => { alive(); onSent(e.loaded) }
    xhr.onload = () => settle(xhr.status)
    xhr.onerror = () => settle(0)
    xhr.onabort = () => settle(0)
    alive()
    xhr.send(body)
  })
}

// Resolves to { error: null } or { error: { status, message } }, the shape
// classifyUpload already reads.
async function resumableUpload({
  file, bucket, path, token, contentType, state, onProgress, onWaiting = () => {},
  url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  XHR = globalThis.XMLHttpRequest, stallMs = STALL_MS, delays = RETRY_DELAYS_MS, wait = pause,
}) {
  const endpoint = `${String(url || '').trim().replace(/\/+$/, '')}/storage/v1/upload/resumable/sign`
  const base = { apikey: key, Authorization: `Bearer ${key}`, 'x-signature': token, 'Tus-Resumable': '1.0.0' }
  const size = file.size
  let furthest = 0
  let failures = 0

  const report = (bytes) => onProgress(Math.min(1, bytes / size))
  const advanced = (bytes) => {
    if (bytes > furthest) {
      furthest = bytes
      failures = 0
    }
    onWaiting(false)
    report(bytes)
  }
  // Returns the error to give up with, or null to try again.
  const setback = async (res) => {
    failures += 1
    if (failures > delays.length) return { status: res.status, message: res.text || 'network' }
    onWaiting(true)
    // Bytes handed to a dead connection are not bytes that arrived: show
    // only what the server has confirmed.
    report(furthest)
    await wait(delays[failures - 1])
    return null
  }
  // A refusal will not change by asking again. The address is forgotten, so
  // a later press starts cleanly and hears the reason in full.
  const refused = (res) => {
    state.location = null
    return { error: { status: res.status, message: res.text } }
  }

  for (;;) {
    let offset = 0
    let res
    if (!state.location) {
      const meta = { bucketName: bucket, objectName: path, contentType }
      res = await send(XHR, stallMs, 'POST', endpoint, {
        ...base,
        'x-upsert': 'false',
        'Upload-Length': String(size),
        'Upload-Metadata': Object.entries(meta).map(([k, v]) => `${k} ${btoa(v)}`).join(','),
      }, null)
      const location = res.status === 201 ? res.header('Location') : null
      if (location) state.location = new URL(location, endpoint).href
      else if (/already exists|duplicate/i.test(res.text)) return { error: { status: 409, message: res.text } }
    } else {
      res = await send(XHR, stallMs, 'HEAD', state.location, base, null)
      const known = res.status >= 200 && res.status < 300 ? Number(res.header('Upload-Offset') ?? NaN) : NaN
      if (Number.isInteger(known)) offset = known
      // The server no longer holds it: begin a new one.
      else if (res.status === 404 || res.status === 410) state.location = null
    }

    // 201 for a new upload, 200 or 204 for one being carried on.
    const ready = state.location && res.status >= 200 && res.status < 300
    if (!ready) {
      if (!isTransient(res.status) && res.status !== 404 && res.status !== 410) return refused(res)
      const error = await setback(res)
      if (error) return { error }
      continue
    }

    advanced(offset)
    while (offset < size) {
      const from = offset
      res = await send(XHR, stallMs, 'PATCH', state.location, {
        ...base,
        'Upload-Offset': String(from),
        'Content-Type': 'application/offset+octet-stream',
      }, file.slice(from, from + PIECE_BYTES), (sent) => { onWaiting(false); report(from + sent) })
      const next = res.status === 204 || res.status === 200 ? Number(res.header('Upload-Offset') ?? NaN) : NaN
      if (!(next > from)) break
      offset = next
      advanced(offset)
    }
    if (offset >= size) return { error: null }
    if (!isTransient(res.status) && res.status !== 404 && res.status !== 410 && !(res.status >= 200 && res.status < 300)) return refused(res)
    const error = await setback(res)
    if (error) return { error }
  }
}

module.exports = { resumableUpload, PIECE_BYTES, STALL_MS, RETRY_DELAYS_MS }
