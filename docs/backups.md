# Backups

The free database plan takes no backups. A nightly job makes them, inside a
**private** repository, encrypted before they leave the job. Until the setup
below is done, **there is no backup**.

## What is kept

| Copy | Where (private repository, release assets) | Kept |
| --- | --- | --- |
| Database: roles, schema, data, including administrator accounts, and a list of stored files | release `db`, one file a night | 30 days, and never fewer than the last 7 |
| Every uploaded file | releases `files-0` to `files-f`, uploaded once | while it exists, then 30 days |

A submission the administrator purges therefore leaves the backups within 30
days too.

Not covered: Vercel settings and environment variables, and the secrets listed
below. Source code is already on GitHub.

## Setup (founder, once)

1. Create a **private** repository named `sarp-backups`, with a README, and
   give the Claude GitHub App access to it.
2. On a laptop, install [age](https://github.com/FiloSottile/age/releases) and
   run `age-keygen -o sarp-backup-key.txt`. It prints a public key starting
   `age1`. Keep the file in two places off GitHub, for example a password
   manager and a USB stick. **Without it the backups cannot be opened.**
3. In `sarp-backups`, Settings, Secrets and variables, Actions:
   - Variable `AGE_RECIPIENT`: the `age1` public key.
   - Secret `SUPABASE_DB_URL`: Supabase dashboard, Connect, **Session pooler**
     connection string, with the database password in it.
   - Secret `SUPABASE_SERVICE_ROLE_KEY`: Supabase dashboard, Project settings,
     API keys. This key can read and change everything; it goes nowhere else.
4. Add [`backups/backup.yml`](backups/backup.yml) as
   `.github/workflows/backup.yml` there, with `ref:` set to a reviewed commit
   of this repository, then run it once from the Actions tab.

A failed night sends GitHub's failed-workflow email.

## Restoring

Restore into a **new** Supabase project, never over the live one.

```bash
gh release download db --repo <owner>/sarp-backups -p 'db-YYYY-MM-DD.tar.gz.age'
age -d -i sarp-backup-key.txt db-YYYY-MM-DD.tar.gz.age | tar -xz
psql --single-transaction -v ON_ERROR_STOP=1 -f roles.sql -f schema.sql \
  -c 'SET session_replication_role = replica' -f data.sql "<new project connection string>"

mkdir copies
for x in 0 1 2 3 4 5 6 7 8 9 a b c d e f; do
  gh release download "files-$x" --repo <owner>/sarp-backups -D copies || true
done
SUPABASE_URL=<new project URL> SUPABASE_SERVICE_ROLE_KEY=<its key> \
  node scripts/backup/restore-files.mjs files.json copies sarp-backup-key.txt
```

The database steps follow Supabase's
[backup guide](https://supabase.com/docs/guides/deployment/ci/backups). A
restore has **not yet been rehearsed** on a real project.
