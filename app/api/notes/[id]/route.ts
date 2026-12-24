import { db, ensureSchema } from '../../db'

export const runtime = 'edge'

type Row = { id: string; owner: string; title: string; body: string; updated_at: number; share_code: string }

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const owner = request.headers.get('x-owner') ?? ''
  const database = db()
  await ensureSchema(database)

  const row = await database
    .prepare('SELECT id, owner, title, body, updated_at, share_code FROM notes WHERE id = ?')
    .bind(id)
    .first<Row>()

  if (!row || row.owner !== owner) return Response.json({ error: 'not_found' }, { status: 404 })

  const history = await database
    .prepare('SELECT id, created_at, body FROM revisions WHERE note_id = ? ORDER BY created_at DESC LIMIT 20')
    .bind(id)
    .all<{ id: string; created_at: number; body: string }>()

  return Response.json({
    id: row.id,
    title: row.title,
    body: row.body,
    updated_at: row.updated_at,
    share_code: row.share_code,
    revisions: history.results ?? []
  })
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const owner = request.headers.get('x-owner') ?? ''

  let payload: { title?: string; body?: string } = {}
  try {
    payload = await request.json()
  } catch {
    return Response.json({ error: 'bad_json' }, { status: 400 })
  }

  const database = db()
  await ensureSchema(database)

  const row = await database
    .prepare('SELECT owner, title, body, share_code FROM notes WHERE id = ?')
    .bind(id)
    .first<{ owner: string; title: string; body: string; share_code: string }>()
  if (!row || row.owner !== owner) return Response.json({ error: 'not_found' }, { status: 404 })

  const title = (payload.title ?? row.title).slice(0, 200)
  const body = (payload.body ?? row.body).slice(0, 100_000)
  const now = Date.now()

  if (body !== row.body) {
    await database
      .prepare('INSERT INTO revisions (id, note_id, body, created_at) VALUES (?, ?, ?, ?)')
      .bind(crypto.randomUUID(), id, row.body, now)
      .run()
  }

  await database.prepare('UPDATE notes SET title = ?, body = ?, updated_at = ? WHERE id = ?').bind(title, body, now, id).run()

  return Response.json({ id, title, body, updated_at: now, share_code: row.share_code })
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const owner = request.headers.get('x-owner') ?? ''
  const database = db()
  await ensureSchema(database)

  const row = await database.prepare('SELECT owner FROM notes WHERE id = ?').bind(id).first<{ owner: string }>()
  if (!row || row.owner !== owner) return Response.json({ error: 'not_found' }, { status: 404 })

  await database.prepare('DELETE FROM revisions WHERE note_id = ?').bind(id).run()
  await database.prepare('DELETE FROM notes WHERE id = ?').bind(id).run()
  return Response.json({ deleted: true })
}
