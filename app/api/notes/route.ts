import { code, db, ensureSchema } from '../db'

export const runtime = 'edge'

type Note = { id: string; title: string; body: string; updated_at: number; share_code: string }

export async function GET(request: Request) {
  const owner = request.headers.get('x-owner') ?? ''
  if (owner.length < 8) return Response.json({ error: 'missing_owner' }, { status: 400 })

  const database = db()
  await ensureSchema(database)
  const rows = await database
    .prepare('SELECT id, title, body, updated_at, share_code FROM notes WHERE owner = ? ORDER BY updated_at DESC LIMIT 200')
    .bind(owner)
    .all<Note>()

  return Response.json({ notes: rows.results ?? [] })
}

export async function POST(request: Request) {
  const owner = request.headers.get('x-owner') ?? ''
  if (owner.length < 8) return Response.json({ error: 'missing_owner' }, { status: 400 })

  let payload: { title?: string; body?: string } = {}
  try {
    payload = await request.json()
  } catch {
    payload = {}
  }

  const database = db()
  await ensureSchema(database)

  const id = crypto.randomUUID()
  const shareCode = code()
  const now = Date.now()
  const title = (payload.title ?? '').slice(0, 200)
  const body = (payload.body ?? '').slice(0, 100_000)

  await database
    .prepare(
      'INSERT INTO notes (id, owner, share_code, title, body, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
    .bind(id, owner, shareCode, title, body, now, now)
    .run()

  return Response.json({ id, title, body, updated_at: now, share_code: shareCode })
}
