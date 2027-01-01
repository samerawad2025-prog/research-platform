// Nightly encrypted backup of the database and the uploaded files.
//
// Runs inside a PRIVATE GitHub repository (see docs/backups.md), never this
// public one. Everything that leaves the job is encrypted with an age public
// key; the matching private key is held by the founder, outside GitHub.
//
// Layout in the private repository, as release assets (no git history grows):
//   release "db"        db-YYYY-MM-DD.tar.gz.age   SQL dumps plus the file manifest
//   release "files-<x>" <sha256>.age               one per stored file, uploaded once
//   release "state"     missing.json               when a file was first seen gone
//
// Retention honours deletion: a dump is kept 30 days, and a file's copy is
// removed 30 days after the file leaves Storage.
import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtemp, readFile, rm, writeFile, stat, mkdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { pathToFileURL } from 'node:url'

const run = promisify(execFile)
export const KEEP_DAYS = 30
export const KEEP_DUMPS_AT_LEAST = 7
const DAY = 86400000

export const assetName = (f) => createHash('sha256').update(`${f.bucket}/${f.name}`).digest('hex') + '.age'
export const fileRelease = (asset) => `files-${asset[0]}`

// Which dumps are old enough to remove. The newest few always stay, so a job
// that stopped running for a month does not then delete every copy.
export function expiredDumps(names, today) {
  const dated = names.map((n) => [n, /^db-(\d{4}-\d{2}-\d{2})\./.exec(n)?.[1]]).filter(([, d]) => d)
    .sort((a, b) => (a[1] < b[1] ? 1 : -1))
  return dated.slice(KEEP_DUMPS_AT_LEAST)
    .filter(([, d]) => Date.parse(today) - Date.parse(d) > KEEP_DAYS * DAY).map(([n]) => n).sort()
}

// Returns the file copies to remove and the new "first seen gone" record.
export function expiredFiles(stored, live, missing, today) {
  const next = {}
  const remove = []
  for (const asset of stored) {
    if (live.has(asset)) continue
    const since = missing[asset] || today
    if (Date.parse(today) - Date.parse(since) > KEEP_DAYS * DAY) remove.push(asset)
    else next[asset] = since
  }
  return { remove, missing: next }
}

function need(env, key) {
  const value = String(env[key] || '').trim()
  if (!value) throw new Error(`Missing ${key}`)
  return value
}

export async function backup(env, deps) {
  const recipient = need(env, 'AGE_RECIPIENT')
  if (!recipient.startsWith('age1')) throw new Error('AGE_RECIPIENT must be an age public key (age1...), never the secret key')
  const { store, source, dump, encrypt, log = console.log, today = new Date().toISOString().slice(0, 10) } = deps
  // The one check that must never be skipped.
  if (!(await store.isPrivate())) throw new Error('Refusing to back up: the destination repository is not private')

  const work = await mkdtemp(path.join(tmpdir(), 'sarp-backup-'))
  try {
    const files = await source.list()
    const stored = new Map() // asset -> release tag
    for (const tag of await store.releases()) {
      if (tag.startsWith('files-')) for (const a of await store.assets(tag)) stored.set(a, tag)
    }
    // An empty listing while copies exist means the listing is wrong, not
    // that everything was deleted. Stop before anything is aged out.
    if (!files.length && stored.size) throw new Error('Storage listed no files but copies exist; nothing was changed')

    const manifest = []
    let added = 0
    for (const f of files) {
      const asset = assetName(f)
      manifest.push({ asset, bucket: f.bucket, name: f.name, size: f.size, type: f.type })
      if (stored.has(asset)) continue
      const bytes = await source.download(f)
      if (bytes.length !== f.size) throw new Error(`A stored file came back incomplete (${bytes.length} of ${f.size} bytes)`)
      const plain = path.join(work, 'file')
      const sealed = path.join(work, asset)
      await writeFile(plain, bytes)
      await encrypt(plain, sealed, recipient)
      await store.upload(fileRelease(asset), sealed)
      await rm(plain)
      await rm(sealed)
      added++
    }

    const dumpDir = path.join(work, 'dump')
    await mkdir(dumpDir)
    await dump(dumpDir)
    for (const name of ['roles.sql', 'schema.sql', 'data.sql']) {
      const size = (await stat(path.join(dumpDir, name)).catch(() => null))?.size
      if (!size) throw new Error(`The database dump is missing ${name}`)
    }
    if (!(await readFile(path.join(dumpDir, 'data.sql'), 'utf8')).includes('papers')) {
      throw new Error('The data dump has no papers table; not keeping it')
    }
    await writeFile(path.join(dumpDir, 'files.json'), JSON.stringify(manifest))
    const tar = path.join(work, 'db.tar.gz')
    const sealedDump = path.join(work, `db-${today}.tar.gz.age`)
    await run('tar', ['-czf', tar, '-C', dumpDir, '.'])
    await encrypt(tar, sealedDump, recipient)
    await store.upload('db', sealedDump)

    // Ageing out happens only after tonight's copy is safely stored.
    for (const name of expiredDumps(await store.assets('db'), today)) await store.remove('db', name)
    const live = new Set(manifest.map((m) => m.asset))
    const { remove, missing } = expiredFiles([...stored.keys()], live, await store.readState(), today)
    for (const asset of remove) await store.remove(stored.get(asset), asset)
    await store.writeState(missing)

    const summary = { files: manifest.length, added, removed: remove.length }
    log(`Backup complete: ${JSON.stringify(summary)}`)
    return summary
  } finally {
    await rm(work, { recursive: true, force: true })
  }
}

// ---- the real adapters -----------------------------------------------------

export const ageEncrypt = (from, to, recipient) => run('age', ['-r', recipient, '-o', to, from])

// The three dumps Supabase documents for restoring a project. The rows of
// storage.objects are left out: uploading the files back creates them, and a
// restored row without its file would make the upload look already done.
export function supabaseDump(dbUrl) {
  return async (dir) => {
    const base = ['db', 'dump', '--db-url', dbUrl]
    const quiet = async (args) => {
      // A failed command echoes its arguments, which include the password.
      try { await run('supabase', args, { maxBuffer: 64 * 1024 * 1024 }) } catch (e) {
        throw new Error(`Database dump failed: ${String(e.stderr || '').split(dbUrl).join('[db]').slice(-600)}`)
      }
    }
    await quiet([...base, '-f', path.join(dir, 'roles.sql'), '--role-only'])
    await quiet([...base, '-f', path.join(dir, 'schema.sql')])
    await quiet([...base, '-f', path.join(dir, 'data.sql'), '--data-only', '--use-copy',
      '-x', 'storage.buckets_vectors', '-x', 'storage.vector_indexes', '-x', 'storage.objects'])
  }
}

export function storageSource(url, key, fetchImpl = fetch) {
  const base = url.replace(/\/+$/, '') + '/storage/v1'
  const headers = { apikey: key, authorization: `Bearer ${key}` }
  const call = async (route, init) => {
    const res = await fetchImpl(base + route, { ...init, headers: { ...headers, ...init?.headers }, signal: AbortSignal.timeout(120000) })
    if (!res.ok) throw new Error(`Storage answered ${res.status}`)
    return res
  }
  async function walk(bucket, prefix, out) {
    for (let offset = 0; ; offset += 100) {
      const page = await (await call(`/object/list/${encodeURIComponent(bucket)}`, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ prefix, limit: 100, offset, sortBy: { column: 'name', order: 'asc' } }),
      })).json()
      for (const item of page) {
        const name = prefix ? `${prefix}/${item.name}` : item.name
        if (item.id === null) await walk(bucket, name, out) // a folder
        else out.push({ bucket, name, size: item.metadata?.size, type: item.metadata?.mimetype || 'application/octet-stream' })
      }
      if (page.length < 100) return
    }
  }
  return {
    async list() {
      const out = []
      for (const b of await (await call('/bucket')).json()) await walk(b.id, '', out)
      return out
    },
    async download(f) {
      const route = `/object/${[f.bucket, ...f.name.split('/')].map(encodeURIComponent).join('/')}`
      return Buffer.from(await (await call(route)).arrayBuffer())
    },
  }
}

export function releaseStore(repo) {
  const gh = async (...args) => (await run('gh', args, { maxBuffer: 16 * 1024 * 1024 })).stdout
  const known = new Set()
  async function releases() {
    const out = await gh('api', `repos/${repo}/releases?per_page=100`, '--jq', '.[].tag_name')
    out.split('\n').filter(Boolean).forEach((t) => known.add(t))
    return [...known]
  }
  async function ensure(tag) {
    if (!known.has(tag) && !(await releases()).includes(tag)) {
      await gh('release', 'create', tag, '--repo', repo, '--title', tag, '--notes', 'Encrypted backup copies.')
      known.add(tag)
    }
  }
  return {
    isPrivate: async () => (await gh('api', `repos/${repo}`, '--jq', '.private')).trim() === 'true',
    releases,
    async assets(tag) {
      const id = (await gh('api', `repos/${repo}/releases/tags/${tag}`, '--jq', '.id')).trim()
      const out = []
      for (let page = 1; ; page++) {
        const names = (await gh('api', `repos/${repo}/releases/${id}/assets?per_page=100&page=${page}`, '--jq', '.[].name')).split('\n').filter(Boolean)
        out.push(...names)
        if (names.length < 100) return out
      }
    },
    async upload(tag, file) {
      await ensure(tag)
      await gh('release', 'upload', tag, file, '--repo', repo, '--clobber')
    },
    async remove(tag, name) {
      await gh('release', 'delete-asset', tag, name, '--repo', repo, '--yes')
    },
    async readState() {
      if (!(await releases()).includes('state') || !(await this.assets('state')).includes('missing.json')) return {}
      return JSON.parse(await gh('release', 'download', 'state', '--repo', repo, '-p', 'missing.json', '-O', '-'))
    },
    async writeState(value) {
      const dir = await mkdtemp(path.join(tmpdir(), 'sarp-state-'))
      await writeFile(path.join(dir, 'missing.json'), JSON.stringify(value))
      await this.upload('state', path.join(dir, 'missing.json'))
      await rm(dir, { recursive: true, force: true })
    },
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const env = process.env
  backup(env, {
    store: releaseStore(need(env, 'GITHUB_REPOSITORY')),
    source: storageSource(need(env, 'SUPABASE_URL'), need(env, 'SUPABASE_SERVICE_ROLE_KEY')),
    dump: supabaseDump(need(env, 'SUPABASE_DB_URL')),
    encrypt: ageEncrypt,
  }).catch((error) => {
    console.error(error.message)
    process.exit(1)
  })
}
