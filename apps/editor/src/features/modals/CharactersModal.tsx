'use client'

import { useCallback, useEffect, useState, type CSSProperties } from 'react'

import { payloadRead } from '@/lib/editorClient'
import { editorPayloadJson } from '@/lib/editorPayload'

type Char = { id: string; name?: string; slug?: string; portrait?: string | null }

type Props = {
  open: boolean
  onClose: () => void
  writable: boolean
  storyId: string | null
  onChanged: () => void
}

export function CharactersModal({ open, onClose, writable, storyId, onChanged }: Props) {
  const [docs, setDocs] = useState<Char[]>([])
  const [err, setErr] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [portrait, setPortrait] = useState('')

  const load = useCallback(async () => {
    if (!storyId) {
      setDocs([])
      return
    }
    const r = await payloadRead(
      `characters?limit=200&depth=0&where[story][equals]=${encodeURIComponent(storyId)}`,
    )
    if (!r.ok) return
    const j = (await r.json()) as { docs: Char[] }
    setDocs(j.docs)
  }, [storyId])

  useEffect(() => {
    if (!open) return
    void load()
  }, [open, load])

  if (!open) return null

  const add = async () => {
    if (!writable || !storyId || !name.trim()) return
    setErr(null)
    try {
      const s = slug.trim() || `char-${Date.now().toString(36)}`
      await editorPayloadJson('characters', {
        method: 'POST',
        body: JSON.stringify({
          story: storyId,
          name: name.trim(),
          slug: s,
          portrait: portrait.trim() || null,
        }),
      })
      setName('')
      setSlug('')
      setPortrait('')
      await load()
      onChanged()
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    }
  }

  const patch = async (c: Char) => {
    if (!writable) return
    setErr(null)
    try {
      await editorPayloadJson(`characters/${encodeURIComponent(c.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: c.name,
          slug: c.slug,
          portrait: c.portrait || null,
        }),
      })
      await load()
      onChanged()
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    }
  }

  const del = async (id: string) => {
    if (!writable || !window.confirm('Удалить персонажа?')) return
    setErr(null)
    try {
      await editorPayloadJson(`characters/${encodeURIComponent(id)}`, { method: 'DELETE' })
      await load()
      onChanged()
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    }
  }

  return (
    <div style={overlay} role="dialog" aria-modal>
      <div style={card}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <h2 style={{ margin: 0, fontSize: 18 }}>Персонажи</h2>
          <button type="button" onClick={onClose}>
            Закрыть
          </button>
        </div>
        {!storyId ? (
          <p style={{ color: '#b45309' }}>Выберите историю в фильтре шапки.</p>
        ) : (
          <>
            {err ? <p style={{ color: '#c00' }}>{err}</p> : null}
            <div style={{ marginTop: 12 }}>
              {docs.map((c) => (
                <CharRow key={c.id} c={c} writable={writable} onSave={patch} onDelete={del} />
              ))}
            </div>
            <h3 style={{ fontSize: 14, marginTop: 20 }}>Новый персонаж</h3>
            <label style={lbl}>
              Имя
              <input style={inp} value={name} onChange={(e) => setName(e.target.value)} disabled={!writable} />
            </label>
            <label style={lbl}>
              Slug
              <input style={inp} value={slug} onChange={(e) => setSlug(e.target.value)} disabled={!writable} />
            </label>
            <label style={lbl}>
              Portrait (media id)
              <input style={inp} value={portrait} onChange={(e) => setPortrait(e.target.value)} disabled={!writable} />
            </label>
            <button type="button" onClick={() => void add()} disabled={!writable}>
              Добавить
            </button>
          </>
        )}
      </div>
    </div>
  )
}

function CharRow({
  c,
  writable,
  onSave,
  onDelete,
}: {
  c: Char
  writable: boolean
  onSave: (c: Char) => void
  onDelete: (id: string) => void
}) {
  const [name, setName] = useState(c.name ?? '')
  const [slug, setSlug] = useState(c.slug ?? '')
  const [portrait, setPortrait] = useState(typeof c.portrait === 'string' ? c.portrait : '')
  useEffect(() => {
    setName(c.name ?? '')
    setSlug(c.slug ?? '')
    setPortrait(typeof c.portrait === 'string' ? c.portrait : '')
  }, [c])

  return (
    <div
      style={{
        border: '1px solid #e2e8f0',
        borderRadius: 8,
        padding: 10,
        marginBottom: 8,
      }}
    >
      <label style={lbl}>
        Имя
        <input style={inp} value={name} onChange={(e) => setName(e.target.value)} disabled={!writable} />
      </label>
      <label style={lbl}>
        Slug
        <input style={inp} value={slug} onChange={(e) => setSlug(e.target.value)} disabled={!writable} />
      </label>
      <label style={lbl}>
        Portrait id
        <input style={inp} value={portrait} onChange={(e) => setPortrait(e.target.value)} disabled={!writable} />
      </label>
      <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
        <button type="button" onClick={() => onSave({ ...c, name, slug, portrait: portrait || null })} disabled={!writable}>
          Сохранить
        </button>
        <button type="button" onClick={() => onDelete(c.id)} disabled={!writable} style={{ color: '#b91c1c' }}>
          Удалить
        </button>
      </div>
    </div>
  )
}

const overlay: CSSProperties = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(15,23,42,0.45)',
  zIndex: 50,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 16,
}

const card: CSSProperties = {
  background: '#fff',
  borderRadius: 12,
  maxWidth: 480,
  width: '100%',
  maxHeight: '90vh',
  overflow: 'auto',
  padding: 20,
}

const lbl: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 4,
  fontSize: 12,
  marginTop: 6,
}

const inp: CSSProperties = {
  padding: '6px 8px',
  border: '1px solid #cbd5e1',
  borderRadius: 6,
}
