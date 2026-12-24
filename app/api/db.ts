import { getRequestContext } from '@cloudflare/next-on-pages'

export const runtime = 'edge'

export type Env = { DB: D1Database }

export function db() {
  const env = getRequestContext().env as unknown as Env
  return env.DB
}

const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'

export function code(length = 8) {
  const bytes = new Uint8Array(length)
  crypto.getRandomValues(bytes)
  let out = ''
  for (let i = 0; i < length; i++) out += ALPHABET[bytes[i] % ALPHABET.length]
  return out
}

export async function ensureSchema(database: D1Database) {
  await database
    .prepare(
      `CREATE TABLE IF NOT EXISTS notes (
         id TEXT PRIMARY KEY,
         owner TEXT NOT NULL,
         share_code TEXT NOT NULL UNIQUE,
         title TEXT NOT NULL,
         body TEXT NOT NULL,
         created_at INTEGER NOT NULL,
         updated_at INTEGER NOT NULL
       )`
    )
    .run()
  await database
    .prepare(
      `CREATE TABLE IF NOT EXISTS revisions (
         id TEXT PRIMARY KEY,
         note_id TEXT NOT NULL,
         body TEXT NOT NULL,
         created_at INTEGER NOT NULL
       )`
    )
    .run()
  await database.prepare(`CREATE INDEX IF NOT EXISTS idx_revisions_note ON revisions(note_id, created_at DESC)`).run()
  await database.prepare(`CREATE INDEX IF NOT EXISTS idx_notes_owner ON notes(owner, updated_at DESC)`).run()
}
