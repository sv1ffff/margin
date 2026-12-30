'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

type Note = { id: string; title: string; body: string; updated_at: number; share_code: string }
type Lang = 'en' | 'ar'

const dict = {
  en: {
    tagline: 'notes with a memory',
    new: 'New note',
    untitled: 'Untitled',
    notes: 'Notes',
    saved: 'Saved',
    saving: 'Saving…',
    share: 'Share',
    copied: 'Link copied',
    history: 'History',
    empty: 'No notes yet. Start one.',
    placeholder: 'Start writing…',
    titlePlaceholder: 'Note title',
    theme: 'Theme',
    lang: 'Language',
    revisions: 'Earlier versions',
    noRevisions: 'No earlier versions yet.',
    delete: 'Delete',
    shareNote: 'Anyone with this link can read the note.',
    words: 'words'
  },
  ar: {
    tagline: 'نوتس بذاكرة',
    new: 'نوتة جديدة',
    untitled: 'بدون عنوان',
    notes: 'النوتس',
    saved: 'اتحفظ',
    saving: 'بيتحفظ…',
    share: 'شارك',
    copied: 'اللينك اتنسخ',
    history: 'السجل',
    empty: 'مفيش نوتس. ابدأ واحدة.',
    placeholder: 'ابدأ الكتابة…',
    titlePlaceholder: 'عنوان النوتة',
    theme: 'الوضع',
    lang: 'اللغة',
    revisions: 'نسخ قديمة',
    noRevisions: 'مفيش نسخ قديمة لسه.',
    delete: 'امسح',
    shareNote: 'أي حد معاه اللينك يقدر يقرا النوتة.',
    words: 'كلمة'
  }
}

const uid = () => Math.random().toString(36).slice(2, 12)

function getOwner() {
  const key = 'margin.owner'
  let owner = localStorage.getItem(key)
  if (!owner) {
    owner = `${uid()}${uid()}`
    localStorage.setItem(key, owner)
  }
  return owner
}

export default function MarginApp() {
  const [lang, setLang] = useState<Lang>('en')
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')
  const [notes, setNotes] = useState<Note[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle')
  const [copied, setCopied] = useState(false)
  const [revisions, setRevisions] = useState<{ id: string; created_at: number; body: string }[]>([])
  const [showHistory, setShowHistory] = useState(false)
  const ownerRef = useRef<string>('')
  const saveTimer = useRef<number | null>(null)
  const t = (k: keyof (typeof dict)['en']) => dict[lang][k]

  useEffect(() => {
    ownerRef.current = getOwner()
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
    document.documentElement.dataset.theme = theme
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#14161B' : '#F5F4EF')
  }, [lang, theme])

  useEffect(() => {
    void (async () => {
      const res = await fetch('/api/notes', { headers: { 'x-owner': ownerRef.current } })
      if (!res.ok) return
      const data = (await res.json()) as { notes: Note[] }
      setNotes(data.notes)
      if (data.notes.length) open(data.notes[0])
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const active = useMemo(() => notes.find((n) => n.id === activeId) ?? null, [notes, activeId])

  const open = (note: Note) => {
    setActiveId(note.id)
    setTitle(note.title)
    setBody(note.body)
    setStatus('saved')
    setShowHistory(false)
    setRevisions([])
    void (async () => {
      const res = await fetch(`/api/notes/${note.id}`, { headers: { 'x-owner': ownerRef.current } })
      if (!res.ok) return
      const data = (await res.json()) as { revisions: { id: string; created_at: number; body: string }[] }
      setRevisions(data.revisions ?? [])
    })()
  }

  const create = async () => {
    const res = await fetch('/api/notes', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-owner': ownerRef.current },
      body: JSON.stringify({ title: '', body: '' })
    })
    if (!res.ok) return
    const note = (await res.json()) as Note
    setNotes((cur) => [note, ...cur])
    open(note)
  }

  const persist = useCallback(
    async (id: string, nextTitle: string, nextBody: string) => {
      setStatus('saving')
      const res = await fetch(`/api/notes/${id}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json', 'x-owner': ownerRef.current },
        body: JSON.stringify({ title: nextTitle, body: nextBody })
      })
      if (res.ok) {
        const updated = (await res.json()) as Note
        setNotes((cur) =>
          cur
            .map((n) => (n.id === id ? { ...n, title: updated.title, body: updated.body, updated_at: updated.updated_at } : n))
            .sort((a, b) => b.updated_at - a.updated_at)
        )
        setStatus('saved')
      } else {
        setStatus('idle')
      }
    },
    []
  )

  const scheduleSave = (nextTitle: string, nextBody: string) => {
    if (!activeId) return
    if (saveTimer.current) window.clearTimeout(saveTimer.current)
    setStatus('saving')
    saveTimer.current = window.setTimeout(() => void persist(activeId, nextTitle, nextBody), 800)
  }

  const share = async () => {
    if (!active) return
    const link = `${window.location.origin}/s/${active.share_code}`
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      window.prompt('Link', link)
    }
  }

  const remove = async () => {
    if (!active) return
    await fetch(`/api/notes/${active.id}`, { method: 'DELETE', headers: { 'x-owner': ownerRef.current } })
    setNotes((cur) => cur.filter((n) => n.id !== active.id))
    setActiveId(null)
    setTitle('')
    setBody('')
  }

  const words = body.trim() ? body.trim().split(/\s+/).length : 0

  return (
    <div className="min-h-screen">
      <div className="mx-auto flex min-h-screen w-full max-w-[1180px] flex-col px-4 pb-8 pt-5 md:px-8">
        <header className="flex items-center justify-between">
          <div className="flex items-baseline gap-2.5">
            <span className="serif text-[24px]">Margin</span>
            <span className="label hidden sm:block">{t('tagline')}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
              className="tap rounded-lg border px-2.5 py-1 text-[11px]"
              style={{ borderColor: 'var(--line)' }}
              aria-label={lang === 'en' ? 'التبديل للعربية' : 'Switch to English'}
            >
              {lang === 'en' ? 'ع' : 'EN'}
            </button>
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="tap rounded-lg border px-2.5 py-1 text-[11px]"
              style={{ borderColor: 'var(--line)' }}
              aria-label={t('theme')}
            >
              {theme === 'dark' ? '☀' : '☾'}
            </button>
          </div>
        </header>

        <div className="mt-6 grid flex-1 gap-4 md:grid-cols-[260px_minmax(0,1fr)]">
          <aside className="flex flex-col rounded-2xl border p-3" style={{ borderColor: 'var(--line)', background: 'var(--surface)' }}>
            <button
              onClick={() => void create()}
              className="tap w-full rounded-xl px-3 py-2 text-[12px] font-medium"
              style={{ background: 'var(--accent)', color: 'var(--accent-ink)' }}
            >
              + {t('new')}
            </button>
            <p className="label mt-4">{t('notes')}</p>
            <ul className="mt-2 flex-1 space-y-1 overflow-y-auto">
              {notes.length === 0 && (
                <li className="text-[12px]" style={{ color: 'var(--muted)' }}>
                  {t('empty')}
                </li>
              )}
              {notes.map((note) => (
                <li key={note.id}>
                  <button
                    onClick={() => open(note)}
                    className="tap w-full rounded-lg px-2.5 py-2 text-start"
                    style={{ background: note.id === activeId ? 'var(--raised)' : 'transparent' }}
                  >
                    <bdi className="block truncate text-[12.5px]">{note.title || t('untitled')}</bdi>
                    <span className="block text-[10px]" style={{ color: 'var(--muted)' }}>
                      {new Date(note.updated_at).toLocaleDateString('en-GB')}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </aside>

          <main className="flex min-h-[420px] flex-col rounded-2xl border p-4 md:p-6" style={{ borderColor: 'var(--line)', background: 'var(--surface)' }}>
            {!active ? (
              <div className="grid flex-1 place-items-center text-[13px]" style={{ color: 'var(--muted)' }}>
                {t('empty')}
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3" style={{ borderColor: 'var(--line)' }}>
                  <span className="text-[10.5px]" style={{ color: 'var(--muted)' }}>
                    {status === 'saving' ? t('saving') : status === 'saved' ? t('saved') : ''}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setShowHistory((v) => !v)}
                      className="tap rounded-lg border px-2.5 py-1 text-[11px]"
                      style={{ borderColor: 'var(--line)' }}
                    >
                      {t('history')} · {revisions.length}
                    </button>
                    <button
                      onClick={() => void share()}
                      className="tap rounded-lg px-2.5 py-1 text-[11px] font-medium"
                      style={{ background: 'var(--accent)', color: 'var(--accent-ink)' }}
                    >
                      {copied ? t('copied') : t('share')}
                    </button>
                    <button
                      onClick={() => void remove()}
                      className="tap rounded-lg border px-2 py-1 text-[11px]"
                      style={{ borderColor: 'var(--line)', color: 'var(--muted)' }}
                    >
                      {t('delete')}
                    </button>
                  </div>
                </div>

                {showHistory && (
                  <div className="mt-3 rounded-xl border p-3" style={{ borderColor: 'var(--line)', background: 'var(--raised)' }}>
                    <p className="label">{t('revisions')}</p>
                    {revisions.length === 0 ? (
                      <p className="mt-2 text-[12px]" style={{ color: 'var(--muted)' }}>
                        {t('noRevisions')}
                      </p>
                    ) : (
                      <ul className="mt-2 space-y-2">
                        {revisions.map((rev) => (
                          <li key={rev.id} className="text-[11.5px]" style={{ color: 'var(--muted)' }}>
                            <span dir="ltr">{new Date(rev.created_at).toLocaleString('en-GB')}</span>
                            <button
                              onClick={() => {
                                setBody(rev.body)
                                scheduleSave(title, rev.body)
                              }}
                              className="tap ms-3 underline"
                            >
                              restore
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                <input
                  dir="auto"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value)
                    scheduleSave(e.target.value, body)
                  }}
                  placeholder={t('titlePlaceholder')}
                  className="serif mt-4 w-full bg-transparent text-[26px] outline-none md:text-[32px]"
                  style={{ color: 'var(--ink)' }}
                />
                <textarea
                  dir="auto"
                  value={body}
                  onChange={(e) => {
                    setBody(e.target.value)
                    scheduleSave(title, e.target.value)
                  }}
                  placeholder={t('placeholder')}
                  className="mt-3 min-h-[320px] w-full flex-1 resize-none bg-transparent text-[14px] leading-relaxed outline-none"
                  style={{ color: 'var(--ink)', unicodeBidi: 'plaintext' }}
                />
                <div className="mt-3 flex items-center justify-between border-t pt-2 text-[10px]" style={{ borderColor: 'var(--line)', color: 'var(--muted)' }}>
                  <span>
                    {words} {t('words')}
                  </span>
                  <span>{t('shareNote')}</span>
                </div>
              </>
            )}
          </main>
        <footer
          dir="ltr"
          className="mt-6 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[10px]"
          style={{ color: 'var(--muted)' }}
        >
          <a href="https://saiff.cyou" target="_blank" rel="noopener noreferrer" className="hover:opacity-80">
            Developed by Saif Fikry
          </a>
          <span aria-hidden="true">·</span>
          <a
            href="https://instagram.com/ostrevon"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Powered by Ostrevon"
            className="inline-flex items-center gap-1.5 hover:opacity-80"
          >
            <span>Powered by</span>
            <span
              aria-hidden="true"
              className="inline-block h-[11px] w-[70px]"
              style={{
                backgroundColor: 'currentColor',
                WebkitMaskImage: 'url(/ostrevon-wordmark.svg)',
                maskImage: 'url(/ostrevon-wordmark.svg)',
                WebkitMaskRepeat: 'no-repeat',
                maskRepeat: 'no-repeat',
                WebkitMaskPosition: 'center',
                maskPosition: 'center',
                WebkitMaskSize: 'contain',
                maskSize: 'contain'
              }}
            />
          </a>
        </footer>
        </div>
      </div>
    </div>
  )
}
