// lib/submission/uploadTransport.js
//
// A fetch-shaped transport over XMLHttpRequest, used only for the one file
// upload, because fetch cannot report how much of a body has been sent.
// The Supabase storage client still builds the request (URL, headers, body);
// this only carries it, so the storage protocol is not copied here.
//
// A connection that moves nothing for STALL_MS is given up, so the person
// gets the ordinary "didn't upload, try again" message instead of a
// spinner that never ends. Retrying reuses the same accepted intent.

const STALL_MS = 120_000

function progressFetch(onProgress, { XHR = globalThis.XMLHttpRequest, stallMs = STALL_MS } = {}) {
  return (input, init = {}) =>
    new Promise((resolve, reject) => {
      const xhr = new XHR()
      let timer = null
      const settle = (fn, value) => {
        clearTimeout(timer)
        fn(value)
      }
      const alive = () => {
        clearTimeout(timer)
        timer = setTimeout(() => {
          xhr.abort()
          settle(reject, new TypeError('Upload stalled'))
        }, stallMs)
      }

      xhr.open(init.method || 'GET', String(input))
      new Headers(init.headers || {}).forEach((value, name) => xhr.setRequestHeader(name, value))
      xhr.upload.onprogress = (e) => {
        alive()
        if (e.lengthComputable && e.total > 0) onProgress(Math.min(1, e.loaded / e.total))
      }
      xhr.upload.onload = () => {
        alive()
        onProgress(1)
      }
      xhr.onload = () => {
        const empty = xhr.status === 204 || xhr.status === 205 || xhr.status === 304
        const type = xhr.getResponseHeader('content-type')
        try {
          settle(resolve, new Response(empty ? null : xhr.responseText, { status: xhr.status, headers: type ? { 'content-type': type } : {} }))
        } catch (err) {
          settle(reject, err)
        }
      }
      xhr.onerror = () => settle(reject, new TypeError('Network request failed'))
      xhr.onabort = () => settle(reject, new TypeError('Upload aborted'))
      alive()
      xhr.send(init.body ?? null)
    })
}

module.exports = { progressFetch, STALL_MS }
