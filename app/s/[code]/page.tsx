'use client'

import { useEffect, useState } from 'react'

export const runtime = 'edge'

type Shared = { title: string; body: string; updated_at: number }

export default function SharePage({ params }: { params: Promise<{ code: string }> }) {
  const [note, setNote] = useState<Shared | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    void (async () => {
      const { code } = await params
      const res = await fetch(`/api/share/${code}`)
      if (!res.ok) {
        setError('not found')
        return
      }
      setNote((await res.json()) as Shared)
    })()
  }, [params])

  return (
    <div className="mx-auto w-full max-w-[720px] px-5 py-10">
      <p className="serif text-[20px]">Margin</p>
      {error ? (
        <p className="mt-8 text-[13px]" style={{ color: 'var(--muted)' }}>
          This note is not available. The link may have been removed.
        </p>
      ) : !note ? (
        <p className="mt-8 text-[13px]" style={{ color: 'var(--muted)' }}>
          Loading…
        </p>
      ) : (
        <article className="mt-8">
          <h1 className="serif text-[30px] leading-tight" dir="auto">
            {note.title || 'Untitled'}
          </h1>
          <p className="mt-1 text-[10.5px]" style={{ color: 'var(--muted)' }}>
            <span dir="ltr">{new Date(note.updated_at).toLocaleString('en-GB')}</span>
          </p>
          <div className="mt-6 whitespace-pre-wrap text-[14px] leading-relaxed" dir="auto" style={{ unicodeBidi: 'plaintext' }}>
            {note.body}
          </div>
        </article>
      )}
    </div>
  )
}
