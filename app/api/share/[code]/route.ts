import { cachedRead, db, ensureSchema } from '../../db'

export const runtime = 'edge'

export async function GET(_request: Request, context: { params: Promise<{ code: string }> }) {
  const { code } = await context.params
  if (!/^[a-z0-9]{8}$/.test(code)) return Response.json({ error: 'bad_code' }, { status: 400 })

  const row = await cachedRead('margin.saiff.cyou', `share:${code}`, async () => {
    const database = db()
    await ensureSchema(database)
    return database
      .prepare('SELECT title, body, updated_at FROM notes WHERE share_code = ?')
      .bind(code)
      .first<{ title: string; body: string; updated_at: number }>()
  })

  if (!row) return Response.json({ error: 'not_found' }, { status: 404 })
  return Response.json(row)
}
