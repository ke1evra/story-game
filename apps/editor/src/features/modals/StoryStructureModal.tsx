'use client'

import { useCallback, useEffect, useState, type CSSProperties } from 'react'

import { payloadRead } from '@/lib/editorClient'
import { editorPayloadJson } from '@/lib/editorPayload'

type Story = { id: string; title?: string; slug?: string; synopsis?: string | null }
type Chapter = { id: string; title?: string; order?: number }

type Props = {
  open: boolean
  onClose: () => void
  writable: boolean
  selectedStoryId: string | null
  onPickStory: (id: string) => void
  onChanged: () => void
}

export function StoryStructureModal({
  open,
  onClose,
  writable,
  selectedStoryId,
  onPickStory,
  onChanged,
}: Props) {
  const [stories, setStories] = useState<Story[]>([])
  const [chapters, setChapters] = useState<Chapter[]>([])
  const [editStory, setEditStory] = useState<Story | null>(null)
  const [newTitle, setNewTitle] = useState('')
  const [newSlug, setNewSlug] = useState('')
  const [chTitle, setChTitle] = useState('')
  const [chOrder, setChOrder] = useState('0')
  const [err, setErr] = useState<string | null>(null)

  const loadStories = useCallback(async () => {
    const r = await payloadRead('stories?limit=100&depth=0')
    if (!r.ok) return
    const j = (await r.json()) as { docs: Story[] }
    setStories(j.docs)
  }, [])

  const loadChapters = useCallback(async (sid: string) => {
    const r = await payloadRead(
      `chapters?limit=100&depth=0&where[story][equals]=${encodeURIComponent(sid)}`,
    )
    if (!r.ok) return
    const j = (await r.json()) as { docs: Chapter[] }
    setChapters(j.docs.sort((a, b) => (a.order ?? 0) - (b.order ?? 0)))
  }, [])

  useEffect(() => {
    if (!open) return
    void loadStories()
  }, [open, loadStories])

  useEffect(() => {
    if (!open || !selectedStoryId) {
      setEditStory(null)
      setChapters([])
      return
    }
    const s = stories.find((x) => x.id === selectedStoryId)
    setEditStory(s ?? null)
    void loadChapters(selectedStoryId)
  }, [open, selectedStoryId, stories, loadChapters])

  if (!open) return null

  const saveStory = async () => {
    if (!writable || !editStory) return
    setErr(null)
    try {
      await editorPayloadJson(`stories/${editStory.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: editStory.title,
          slug: editStory.slug,
          synopsis: editStory.synopsis ?? '',
        }),
      })
      await loadStories()
      onChanged()
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    }
  }

  const createStory = async () => {
    if (!writable || !newTitle.trim()) return
    setErr(null)
    try {
      const slug = newSlug.trim() || `story-${Date.now().toString(36)}`
      const created = await editorPayloadJson<{ id: string }>('stories', {
        method: 'POST',
        body: JSON.stringify({
          title: newTitle.trim(),
          slug,
          synopsis: '',
          _status: 'published',
        }),
      })
      setNewTitle('')
      setNewSlug('')
      await loadStories()
      onPickStory(created.id)
      onChanged()
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    }
  }

  const createChapter = async () => {
    if (!writable || !selectedStoryId) return
    setErr(null)
    try {
      await editorPayloadJson('chapters', {
        method: 'POST',
        body: JSON.stringify({
          story: selectedStoryId,
          title: chTitle.trim() || 'Новая глава',
          order: Number(chOrder) || 0,
          _status: 'published',
        }),
      })
      setChTitle('')
      setChOrder('0')
      await loadChapters(selectedStoryId)
      onChanged()
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    }
  }

  const deleteChapter = async (id: string) => {
    if (!writable || !window.confirm('Удалить главу? (если есть сцены — запрос может завершиться ошибкой)')) return
    setErr(null)
    try {
      await editorPayloadJson(`chapters/${encodeURIComponent(id)}`, { method: 'DELETE' })
      if (selectedStoryId) await loadChapters(selectedStoryId)
      onChanged()
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    }
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15,23,42,0.45)',
        zIndex: 50,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
      role="dialog"
      aria-modal
    >
      <div
        style={{
          background: '#fff',
          borderRadius: 12,
          maxWidth: 560,
          width: '100%',
          maxHeight: '90vh',
          overflow: 'auto',
          padding: 20,
          boxShadow: '0 25px 50px rgba(0,0,0,0.15)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0, fontSize: 18 }}>Истории и главы</h2>
          <button type="button" onClick={onClose}>
            Закрыть
          </button>
        </div>
        <p style={{ fontSize: 13, color: '#64748b' }}>
          В шапке всегда выбрана одна история; канвас режется по главе. Здесь — истории и главы.
        </p>
        {err ? <p style={{ color: '#c00', fontSize: 13 }}>{err}</p> : null}

        <label style={lbl}>
          Активная история
          <select
            style={inp}
            value={
              selectedStoryId && stories.some((s) => s.id === selectedStoryId)
                ? selectedStoryId
                : (stories[0]?.id ?? '')
            }
            disabled={stories.length === 0}
            onChange={(e) => onPickStory(e.target.value)}
          >
            {stories.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title ?? s.slug}
              </option>
            ))}
          </select>
        </label>

        <details style={{ marginTop: 16 }}>
          <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Новая история</summary>
          <label style={lbl}>
            Название
            <input style={inp} value={newTitle} onChange={(e) => setNewTitle(e.target.value)} disabled={!writable} />
          </label>
          <label style={lbl}>
            Slug (опц.)
            <input style={inp} value={newSlug} onChange={(e) => setNewSlug(e.target.value)} disabled={!writable} />
          </label>
          <button type="button" onClick={() => void createStory()} disabled={!writable}>
            Создать
          </button>
        </details>

        {editStory ? (
          <section style={{ marginTop: 20 }}>
            <h3 style={{ fontSize: 15 }}>Редактировать историю</h3>
            <label style={lbl}>
              Название
              <input
                style={inp}
                value={editStory.title ?? ''}
                onChange={(e) => setEditStory({ ...editStory, title: e.target.value })}
                disabled={!writable}
              />
            </label>
            <label style={lbl}>
              Slug
              <input
                style={inp}
                value={editStory.slug ?? ''}
                onChange={(e) => setEditStory({ ...editStory, slug: e.target.value })}
                disabled={!writable}
              />
            </label>
            <label style={lbl}>
              Синопсис
              <textarea
                style={{ ...inp, minHeight: 72 }}
                value={editStory.synopsis ?? ''}
                onChange={(e) => setEditStory({ ...editStory, synopsis: e.target.value })}
                disabled={!writable}
              />
            </label>
            <button type="button" onClick={() => void saveStory()} disabled={!writable}>
              Сохранить историю
            </button>
          </section>
        ) : null}

        {selectedStoryId ? (
          <section style={{ marginTop: 20 }}>
            <h3 style={{ fontSize: 15 }}>Главы</h3>
            <ul style={{ listStyle: 'none', padding: 0 }}>
              {chapters.map((c) => (
                <li
                  key={c.id}
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0' }}
                >
                  <span>
                    #{c.order ?? 0} — {c.title}
                  </span>
                  <button type="button" onClick={() => void deleteChapter(c.id)} disabled={!writable} style={{ color: '#b91c1c' }}>
                    Удалить
                  </button>
                </li>
              ))}
            </ul>
            <label style={lbl}>
              Новая глава — название
              <input style={inp} value={chTitle} onChange={(e) => setChTitle(e.target.value)} disabled={!writable} />
            </label>
            <label style={lbl}>
              Порядок
              <input style={inp} value={chOrder} onChange={(e) => setChOrder(e.target.value)} disabled={!writable} />
            </label>
            <button type="button" onClick={() => void createChapter()} disabled={!writable}>
              Добавить главу
            </button>
          </section>
        ) : null}
      </div>
    </div>
  )
}

const lbl: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
  fontSize: 13,
  marginTop: 10,
}

const inp: CSSProperties = {
  padding: '8px 10px',
  border: '1px solid #cbd5e1',
  borderRadius: 6,
}
