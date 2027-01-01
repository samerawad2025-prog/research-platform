// The nightly backup, run end to end with real age encryption against an
// in-memory Storage and an in-memory release store.
const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const hasAge = (() => { try { execFileSync('age', ['--version']); return true } catch { return false } })()

function memoryStore({ isPrivate = true } = {}) {
  const data = new Map()
  let state = {}
  return {
    data,
    isPrivate: async () => isPrivate,
    releases: async () => [...data.keys()],
    assets: async (tag) => [...(data.get(tag)?.keys() || [])],
    upload: async (tag, file) => {
      if (!data.has(tag)) data.set(tag, new Map())
      data.get(tag).set(path.basename(file), fs.readFileSync(file))
    },
    remove: async (tag, name) => { data.get(tag).delete(name) },
    readState: async () => state,
    writeState: async (next) => { state = next },
  }
}

;(async () => {
  const { backup, expiredDumps, expiredFiles, assetName, fileRelease, storageSource } = await import('./backup/backup.mjs')
  const { restoreFiles } = await import('./backup/restore-files.mjs')

  // Retention.
  const days = Array.from({ length: 40 }, (_, i) => `db-${new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10)}.tar.gz.age`)
  assert.deepEqual(expiredDumps(days, '2027-02-09'), days.slice(0, 9))
  assert.deepEqual(expiredDumps(days.slice(0, 7), '2028-01-01'), [], 'the last few copies never age out')
  assert.deepEqual(expiredFiles(['a', 'b', 'c'], new Set(['a']), { b: '2027-01-01' }, '2027-02-15'),
    { remove: ['b'], missing: { c: '2027-02-15' } })

  // Storage listing walks buckets and folders.
  const listed = await storageSource('https://x.test', 'k', async (url, init) => {
    const reply = (body) => ({ ok: true, json: async () => body })
    if (url.endsWith('/bucket')) return reply([{ id: 'papers' }])
    const { prefix } = JSON.parse(init.body)
    return reply(prefix ? [{ id: '2', name: 'b.pdf', metadata: { size: 2, mimetype: 'application/pdf' } }]
      : [{ id: null, name: 'folder' }])
  }).list()
  assert.deepEqual(listed, [{ bucket: 'papers', name: 'folder/b.pdf', size: 2, type: 'application/pdf' }])

  if (!hasAge) {
    // The GitHub runners have no age; the checks workflow installs it.
    assert.ok(!process.env.CI, 'age must be installed in CI')
    console.log('backup: retention and listing passed; age not installed, end-to-end skipped')
    return
  }

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'backup-test-'))
  const keyFile = path.join(dir, 'key.txt')
  execFileSync('age-keygen', ['-o', keyFile], { stdio: 'ignore' })
  const recipient = /age1[0-9a-z]+/.exec(fs.readFileSync(keyFile, 'utf8'))[0]

  const files = new Map([['2026/thesis one.pdf', Buffer.from('SECRET-THESIS-TEXT')], ['2026/two.docx', Buffer.from('second')]])
  const source = {
    list: async () => [...files].map(([name, b]) => ({ bucket: 'papers', name, size: b.length, type: 'application/pdf' })),
    download: async (f) => files.get(f.name),
  }
  const dump = async (out) => {
    fs.writeFileSync(path.join(out, 'roles.sql'), '-- roles')
    fs.writeFileSync(path.join(out, 'schema.sql'), 'create table papers();')
    fs.writeFileSync(path.join(out, 'data.sql'), 'COPY public.papers SECRET-ROW')
  }
  const { ageEncrypt: encrypt } = await import('./backup/backup.mjs')
  const store = memoryStore()
  const env = { AGE_RECIPIENT: recipient }
  const go = (today, extra = {}) => backup(env, { store, source, dump, encrypt, today, log: () => {}, ...extra })

  await assert.rejects(backup(env, { store: memoryStore({ isPrivate: false }), source, dump, encrypt }), /not private/)
  await assert.rejects(backup({ AGE_RECIPIENT: 'AGE-SECRET-KEY-1X' }, { store, source, dump, encrypt }), /public key/)
  assert.equal(store.data.size, 0)

  assert.deepEqual(await go('2027-01-01'), { files: 2, added: 2, removed: 0 })
  for (const release of store.data.values()) {
    for (const [name, bytes] of release) {
      assert.ok(!/SECRET/.test(bytes.toString('latin1')), `${name} holds readable content`)
      assert.ok(!/thesis|docx/.test(name), 'asset names reveal nothing')
    }
  }
  assert.deepEqual(await go('2027-01-02'), { files: 2, added: 0, removed: 0 })

  // The dump and the files come back with the key.
  const out = path.join(dir, 'out')
  const copies = path.join(dir, 'copies')
  fs.mkdirSync(out)
  fs.mkdirSync(copies)
  fs.writeFileSync(path.join(dir, 'db.age'), store.data.get('db').get('db-2027-01-02.tar.gz.age'))
  execFileSync('age', ['-d', '-i', keyFile, '-o', path.join(dir, 'db.tar.gz'), path.join(dir, 'db.age')])
  execFileSync('tar', ['-xzf', path.join(dir, 'db.tar.gz'), '-C', out])
  const manifest = JSON.parse(fs.readFileSync(path.join(out, 'files.json'), 'utf8'))
  for (const m of manifest) fs.writeFileSync(path.join(copies, m.asset), store.data.get(fileRelease(m.asset)).get(m.asset))
  const put = new Map()
  await restoreFiles({
    manifest, folder: copies, keyFile, url: 'https://new.test', key: 'k', log: () => {},
    fetchImpl: async (url, init) => { put.set(decodeURIComponent(url.split('/object/')[1]), init.body); return { ok: true } },
  })
  for (const [name, bytes] of files) assert.deepEqual(put.get(`papers/${name}`), bytes)

  // A listing that suddenly comes back empty changes nothing.
  await assert.rejects(go('2027-01-03', { source: { ...source, list: async () => [] } }), /listed no files/)
  // A cut-off download, or a dump without the data, is not stored as a backup.
  await assert.rejects(go('2027-01-03', { store: memoryStore(), source: { ...source, download: async () => Buffer.from('x') } }), /incomplete/)
  await assert.rejects(go('2027-01-03', { dump: async () => {} }), /missing roles/)
  assert.ok(!store.data.get('db').has('db-2027-01-03.tar.gz.age'))

  // A deleted file keeps its copy for 30 days, then loses it.
  const gone = assetName({ bucket: 'papers', name: '2026/two.docx' })
  files.delete('2026/two.docx')
  await go('2027-01-05')
  assert.ok(store.data.get(fileRelease(gone)).has(gone))
  assert.equal((await go('2027-02-06')).removed, 1)
  assert.ok(!store.data.get(fileRelease(gone)).has(gone))

  fs.rmSync(dir, { recursive: true, force: true })
  console.log('backup: all checks passed')
})().catch((error) => { console.error(error); process.exit(1) })
