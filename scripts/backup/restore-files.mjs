// Puts the backed-up files back into Storage. Run on a trusted computer that
// holds the age secret key; see docs/backups.md.
//
//   node scripts/backup/restore-files.mjs <files.json> <folder of .age copies> <age key file>
//
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY name the project restored INTO.
// Existing objects are left alone, so a second run finishes an interrupted one.
import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { promisify } from 'node:util'
import { pathToFileURL } from 'node:url'

const run = promisify(execFile)

export async function restoreFiles({ manifest, folder, keyFile, url, key, fetchImpl = fetch, log = console.log }) {
  const base = url.replace(/\/+$/, '') + '/storage/v1/object/'
  const done = { restored: 0, present: 0 }
  for (const f of manifest) {
    const { stdout } = await run('age', ['-d', '-i', keyFile, path.join(folder, f.asset)], { encoding: 'buffer', maxBuffer: 256 * 1024 * 1024 })
    if (stdout.length !== f.size) throw new Error(`Copy of a file is incomplete: ${f.asset}`)
    const res = await fetchImpl(base + [f.bucket, ...f.name.split('/')].map(encodeURIComponent).join('/'), {
      method: 'POST', headers: { apikey: key, authorization: `Bearer ${key}`, 'content-type': f.type }, body: stdout,
    })
    if (res.ok) done.restored++
    else if (/exist|Duplicate/i.test(await res.text())) done.present++
    else throw new Error(`Storage answered ${res.status} for ${f.asset}`)
  }
  log(`Files restored: ${JSON.stringify(done)}`)
  return done
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const [manifestFile, folder, keyFile] = process.argv.slice(2)
  const { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key } = process.env
  if (!keyFile || !url || !key) {
    console.error('Usage: SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node restore-files.mjs files.json folder key.txt')
    process.exit(1)
  }
  restoreFiles({ manifest: JSON.parse(await readFile(manifestFile, 'utf8')), folder, keyFile, url, key })
    .catch((error) => { console.error(error.message); process.exit(1) })
}
