// Comments and tracked changes in a file that would be published as it is.
// Synthetic files only.
const assert = require('node:assert/strict')
const JSZip = require('jszip')
const { PDFDocument, PDFName, PDFString } = require('pdf-lib')
const { inspectHiddenContent } = require('../lib/admin/hiddenContent')

async function docx(parts) {
  const zip = new JSZip()
  for (const [name, xml] of Object.entries(parts)) zip.file(name, xml)
  return zip.generateAsync({ type: 'nodebuffer' })
}
async function pdf(subtypes) {
  const doc = await PDFDocument.create()
  const page = doc.addPage()
  const refs = subtypes.map((s) => doc.context.register(doc.context.obj({ Type: 'Annot', Subtype: s, Rect: [0, 0, 10, 10], Contents: PDFString.of('note') })))
  if (refs.length) page.node.set(PDFName.of('Annots'), doc.context.obj(refs))
  return Buffer.from(await doc.save())
}

async function main() {
  const body = (inner) => `<w:document><w:body><w:p>${inner}</w:p></w:body></w:document>`
  const clean = await docx({ 'word/document.xml': body('<w:r><w:t>Text</w:t></w:r><w:instrText>x</w:instrText>') })
  assert.deepEqual(await inspectHiddenContent(clean, 'docx'), { checked: true, comments: 0, tracked: false })

  const noted = await docx({
    'word/document.xml': body('<w:ins w:id="1" w:author="Supervisor" w:date="2026-01-01T00:00:00Z"><w:r><w:t>new</w:t></w:r></w:ins>'),
    'word/comments.xml': '<w:comments><w:comment w:id="0" w:author="Supervisor"/><w:comment w:id="1" w:author="Supervisor"><w:p/></w:comment></w:comments>',
  })
  const found = await inspectHiddenContent(noted, 'docx')
  assert.deepEqual(found, { checked: true, comments: 2, tracked: true })
  assert.ok(!JSON.stringify(found).includes('Supervisor'), 'no content or names leave the check')

  const header = await docx({ 'word/document.xml': body(''), 'word/header1.xml': '<w:hdr><w:del w:id="2" w:author="A"/></w:hdr>' })
  assert.equal((await inspectHiddenContent(header, 'docx')).tracked, true, 'a tracked change in a header counts')

  assert.deepEqual(await inspectHiddenContent(await pdf([]), 'pdf'), { checked: true, comments: 0, tracked: false })
  assert.deepEqual(await inspectHiddenContent(await pdf(['Highlight', 'Text', 'Link', 'Popup']), 'pdf'), { checked: true, comments: 2, tracked: false }, 'links and popups are not notes')

  for (const [bytes, ext] of [[Buffer.from('not a file'), 'docx'], [Buffer.from('%PDF-1.4 x'), 'pdf'], [await docx({ 'other.txt': 'x' }), 'docx'], [clean, 'doc']]) {
    assert.deepEqual(await inspectHiddenContent(bytes, ext), { checked: false }, 'never reported as clean')
  }
  console.log('PASS hidden content: comments, tracked changes and PDF notes are counted; unreadable files are not called clean')
}

main().catch((e) => { console.error(e); process.exit(1) })
