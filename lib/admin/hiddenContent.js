// What a full-text file would publish that nobody sees when reading it:
// Word comments and tracked changes, PDF comment and markup annotations.
// Returns counts only, never any of the content.
const JSZip = require('jszip')
const { PDFDocument, PDFName, PDFDict } = require('pdf-lib')

const MAX_XML_BYTES = 80 * 1024 * 1024
// Links and form fields are part of a document; these are someone's notes on it.
const NOTE_ANNOTATIONS = new Set(['/Text', '/FreeText', '/Highlight', '/Underline', '/StrikeOut', '/Squiggly', '/Ink', '/Caret', '/Stamp', '/FileAttachment'])

async function inspectDocx(bytes) {
  const zip = await JSZip.loadAsync(bytes)
  const parts = Object.values(zip.files).filter((f) => /^word\/(document|comments|footnotes|endnotes|header\d*|footer\d*)\.xml$/.test(f.name))
  if (!parts.some((f) => f.name === 'word/document.xml')) return { checked: false }
  if (parts.reduce((n, f) => n + (f._data?.uncompressedSize || 0), 0) > MAX_XML_BYTES) return { checked: false }
  let comments = 0
  let tracked = false
  for (const part of parts) {
    const xml = await part.async('string')
    if (part.name === 'word/comments.xml') comments = (xml.match(/<w:comment[\s>]/g) || []).length
    else if (/<w:(ins|del|moveFrom|moveTo)\s[^>]*w:author=/.test(xml)) tracked = true
  }
  return { checked: true, comments, tracked }
}

async function inspectPdf(bytes) {
  const pdf = await PDFDocument.load(bytes, { updateMetadata: false })
  let comments = 0
  for (const page of pdf.getPages()) {
    const annots = page.node.Annots()
    for (let i = 0; i < (annots?.size() || 0); i++) {
      const annot = annots.lookupMaybe(i, PDFDict)
      if (NOTE_ANNOTATIONS.has(String(annot?.get(PDFName.of('Subtype'))))) comments++
    }
  }
  return { checked: true, comments, tracked: false }
}

async function inspectHiddenContent(bytes, ext) {
  try {
    if (ext === 'docx') return await inspectDocx(bytes)
    if (ext === 'pdf') return await inspectPdf(bytes)
  } catch {
    // An encrypted or damaged file is reported as not checked, never as clean.
  }
  return { checked: false }
}

module.exports = { inspectHiddenContent }
