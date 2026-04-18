'use client'

import { useCallback, useEffect, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { nativeSelectClassName } from '@/components/ui/form-native'
import { Textarea } from '@/components/ui/textarea'
import { editorJson, payloadRead } from '@/lib/editorClient'
import { cn } from '@/lib/utils'

type ReplyDoc = {
  id?: string
  order?: number
  body?: string
  lineId?: string | null
  speaker?: string | { id: string } | null
}

type Doc = {
  id: string
  order?: number
  title?: string | null
  body?: string
  graphAnchor?: boolean
  lineId?: string | null
  speaker?: string | { id: string } | null
  nextLinearNode?: string | { id: string } | null
  linearContinueLabel?: string | null
  replies?: ReplyDoc[]
}

function relId(v: unknown): string {
  if (v == null) return ''
  if (typeof v === 'string' || typeof v === 'number') return String(v)
  if (typeof v === 'object' && 'id' in v) return String((v as { id: string }).id)
  return ''
}

function speakerName(characters: { id: string; name: string }[], speakerId: string) {
  return characters.find((c) => c.id === speakerId)?.name ?? '—'
}

function previewDialogueText(d: Doc, characters: { id: string; name: string }[]): string {
  const reps = Array.isArray(d.replies) ? [...d.replies] : []
  if (reps.length > 0) {
    reps.sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0))
    return reps
      .map((r) => {
        const sid = relId(r.speaker)
        const who = sid ? speakerName(characters, sid) : '—'
        const t = (r.body ?? '').trim()
        return t ? `${who}: ${t}` : ''
      })
      .filter(Boolean)
      .join('\n')
  }
  const legacy = (d.body ?? '').trim()
  if (!legacy) return ''
  const sid = relId(d.speaker)
  if (!sid) return legacy
  return `${speakerName(characters, sid)}: ${legacy}`
}

function CollapsedNodePreview({
  d,
  characters,
}: {
  d: Doc
  characters: { id: string; name: string }[]
}) {
  const text = previewDialogueText(d, characters)
  return (
    <p className="mb-0 mt-2 whitespace-pre-wrap text-xs text-muted-foreground">
      {text.slice(0, 200)}
      {text.length > 200 ? '…' : ''}
    </p>
  )
}

type Props = {
  sceneId: string
  writable: boolean
  characters: { id: string; name: string }[]
  onChanged?: () => void
}

export function DialogueNodesSection({ sceneId, writable, characters, onChanged }: Props) {
  const [docs, setDocs] = useState<Doc[]>([])
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)

  const reload = useCallback(async () => {
    setLoading(true)
    setErr(null)
    try {
      const r = await payloadRead(
        `dialogue-nodes?limit=200&depth=0&sort=order&where[scene][equals]=${encodeURIComponent(sceneId)}`,
      )
      if (!r.ok) throw new Error(await r.text())
      const j = (await r.json()) as { docs: Doc[] }
      setDocs(j.docs)
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }, [sceneId])

  useEffect(() => {
    void reload()
  }, [reload])

  const addNode = useCallback(async () => {
    if (!writable) return
    setErr(null)
    try {
      const max = docs.reduce((m, d) => Math.max(m, Number(d.order) || 0), -1)
      await editorJson<{ id: string }>('/api/editor/dialogue-nodes', {
        method: 'POST',
        body: JSON.stringify({
          scene: sceneId,
          order: max + 1,
          title: `Реплика ${max + 2}`,
          body: 'Текст…',
          _status: 'published',
        }),
      })
      await reload()
      onChanged?.()
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    }
  }, [writable, docs, sceneId, reload, onChanged])

  const removeNode = useCallback(
    async (nodeId: string) => {
      if (!writable || !window.confirm('Удалить узел и все выборы на нём?')) return
      setErr(null)
      try {
        const r = await payloadRead(
          `choices?limit=200&depth=0&where[dialogueNode][equals]=${encodeURIComponent(nodeId)}`,
        )
        if (!r.ok) throw new Error(await r.text())
        const j = (await r.json()) as { docs: { id: string }[] }
        for (const ch of j.docs) {
          await editorJson(`/api/editor/choices/${encodeURIComponent(ch.id)}`, { method: 'DELETE' })
        }
        await editorJson(`/api/editor/dialogue-nodes/${encodeURIComponent(nodeId)}`, { method: 'DELETE' })
        setEditingId(null)
        await reload()
        onChanged?.()
      } catch (e) {
        setErr(e instanceof Error ? e.message : String(e))
      }
    },
    [writable, reload, onChanged],
  )

  if (loading && docs.length === 0) {
    return <p className="text-xs text-muted-foreground">Загрузка узлов…</p>
  }

  return (
    <section className="mt-6 border-t pt-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="m-0 text-sm font-semibold">Узлы диалога</h3>
        <Button type="button" variant="secondary" size="sm" disabled={!writable} onClick={() => void addNode()}>
          + Узел
        </Button>
      </div>
      {err ? <p className="text-xs text-destructive">{err}</p> : null}
      <ul className="m-0 mt-2 list-none p-0">
        {docs.map((d) => (
          <li key={d.id} className="mb-2">
            <Card className={d.graphAnchor ? 'border-muted bg-muted/30' : ''}>
              <CardContent className="p-3">
                <div className="flex justify-between gap-2">
                  <button
                    type="button"
                    className="min-w-0 flex-1 rounded-md text-left text-sm hover:bg-muted/50"
                    onClick={() => setEditingId((x) => (x === d.id ? null : d.id))}
                  >
                    <strong>#{d.order ?? 0}</strong> {d.title || '(без заголовка)'}
                    {d.graphAnchor ? (
                      <span className="ml-2 text-[10px] text-muted-foreground">якорь графа</span>
                    ) : null}
                  </button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="shrink-0 text-destructive hover:text-destructive"
                    onClick={() => void removeNode(d.id)}
                    disabled={!writable}
                  >
                    Удалить
                  </Button>
                </div>
                {editingId === d.id ? (
                  <NodeEditor
                    doc={d}
                    writable={writable}
                    characters={characters}
                    dialogueOptions={docs
                      .filter((x) => x.id !== d.id)
                      .map((x) => ({
                        id: x.id,
                        label: `#${x.order ?? 0} ${x.title || x.id.slice(-4)}`,
                      }))}
                    onSaved={async () => {
                      await reload()
                      onChanged?.()
                    }}
                  />
                ) : (
                  <CollapsedNodePreview d={d} characters={characters} />
                )}
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  )
}

type ReplyRow = { key: string; order: string; body: string; lineId: string; speaker: string }

function parseReplyRows(doc: Doc): ReplyRow[] {
  const reps = Array.isArray(doc.replies) ? [...doc.replies] : []
  if (reps.length === 0) return []
  reps.sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0))
  return reps.map((r, i) => ({
    key: r.id ?? `r-${i}`,
    order: String(r.order ?? i),
    body: r.body ?? '',
    lineId: typeof r.lineId === 'string' ? r.lineId : '',
    speaker: relId(r.speaker),
  }))
}

function NodeEditor({
  doc,
  writable,
  characters,
  dialogueOptions,
  onSaved,
}: {
  doc: Doc
  writable: boolean
  characters: { id: string; name: string }[]
  dialogueOptions: { id: string; label: string }[]
  onSaved: () => Promise<void>
}) {
  const [order, setOrder] = useState(String(doc.order ?? 0))
  const [title, setTitle] = useState(doc.title ?? '')
  const [lineId, setLineId] = useState(doc.lineId ?? '')
  const [body, setBody] = useState(doc.body ?? '')
  const [replies, setReplies] = useState<ReplyRow[]>(() => parseReplyRows(doc))
  const [graphAnchor, setGraphAnchor] = useState(Boolean(doc.graphAnchor))
  const [speaker, setSpeaker] = useState(relId(doc.speaker))
  const [nextLinear, setNextLinear] = useState(relId(doc.nextLinearNode))
  const [linearContinueLabel, setLinearContinueLabel] = useState(doc.linearContinueLabel ?? '')
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    setOrder(String(doc.order ?? 0))
    setTitle(doc.title ?? '')
    setLineId(doc.lineId ?? '')
    setBody(doc.body ?? '')
    setReplies(parseReplyRows(doc))
    setGraphAnchor(Boolean(doc.graphAnchor))
    setSpeaker(relId(doc.speaker))
    setNextLinear(relId(doc.nextLinearNode))
    setLinearContinueLabel(doc.linearContinueLabel ?? '')
  }, [doc])

  const addReplyRow = useCallback(() => {
    setReplies((prev) => {
      const nextOrder = prev.reduce((m, r) => Math.max(m, Number(r.order) || 0), -1) + 1
      return [...prev, { key: `new-${Date.now()}`, order: String(nextOrder), body: '', lineId: '', speaker: '' }]
    })
  }, [])

  const removeReplyRow = useCallback((key: string) => {
    setReplies((prev) => prev.filter((r) => r.key !== key))
  }, [])

  const updateReplyRow = useCallback((key: string, patch: Partial<ReplyRow>) => {
    setReplies((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)))
  }, [])

  const save = useCallback(async () => {
    if (!writable) return
    setErr(null)
    try {
      const filled = replies
        .filter((r) => r.body.trim().length > 0)
        .map((r, idx) => ({
          order: Number(r.order) || idx,
          body: r.body.trim(),
          lineId: r.lineId.trim() || undefined,
          speaker: r.speaker || null,
        }))

      const payload: Record<string, unknown> = {
        order: Number(order) || 0,
        title: title || undefined,
        lineId: lineId || null,
        graphAnchor,
        speaker: speaker || null,
        nextLinearNode: nextLinear || null,
        linearContinueLabel: linearContinueLabel.trim() || null,
      }

      if (filled.length > 0) {
        payload.replies = filled
        payload.body = ''
      } else {
        payload.replies = []
        payload.body = body
      }

      await editorJson(`/api/editor/dialogue-nodes/${encodeURIComponent(doc.id)}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      })
      await onSaved()
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    }
  }, [
    writable,
    doc.id,
    order,
    title,
    lineId,
    body,
    replies,
    graphAnchor,
    speaker,
    nextLinear,
    linearContinueLabel,
    onSaved,
  ])

  return (
    <div className="mt-3 space-y-2 border-t pt-3">
      <div className="space-y-1">
        <Label className="text-xs">Порядок</Label>
        <Input className="h-8 text-xs" value={order} onChange={(e) => setOrder(e.target.value)} disabled={!writable} />
      </div>
      <div className="space-y-1">
        <Label className="text-xs">Заголовок</Label>
        <Input className="h-8 text-xs" value={title} onChange={(e) => setTitle(e.target.value)} disabled={!writable} />
      </div>
      <div className="space-y-1">
        <Label className="text-xs">lineId</Label>
        <Input className="h-8 text-xs" value={lineId} onChange={(e) => setLineId(e.target.value)} disabled={!writable} />
      </div>
      <div className="space-y-1">
        <Label className="text-xs">Реплики (несколько строк подряд)</Label>
        <p className="mb-1 text-[10px] text-muted-foreground">
          Если список не пуст — он сохраняется как <code className="rounded bg-muted px-0.5">replies</code>, поле body очищается.
          Иначе используется один блок «Текст (body)» ниже.
        </p>
        <ul className="m-0 list-none space-y-2 p-0">
          {replies.map((r) => (
            <li key={r.key} className="rounded-md border border-border/80 p-2">
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <Input
                  className="h-7 w-14 text-xs"
                  title="order"
                  value={r.order}
                  onChange={(e) => updateReplyRow(r.key, { order: e.target.value })}
                  disabled={!writable}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 text-destructive"
                  disabled={!writable}
                  onClick={() => removeReplyRow(r.key)}
                >
                  Удалить
                </Button>
              </div>
              <div className="mb-1 space-y-0.5">
                <Label className="text-[10px] text-muted-foreground">Кто говорит</Label>
                <select
                  className={cn(nativeSelectClassName, 'h-8 w-full text-xs')}
                  value={r.speaker}
                  onChange={(e) => updateReplyRow(r.key, { speaker: e.target.value })}
                  disabled={!writable}
                >
                  <option value="">— выберите персонажа</option>
                  {characters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <Textarea
                className="min-h-[56px] text-xs"
                placeholder="Текст реплики"
                value={r.body}
                onChange={(e) => updateReplyRow(r.key, { body: e.target.value })}
                disabled={!writable}
              />
              <div className="mt-1">
                <Input
                  className="h-7 text-xs"
                  placeholder="lineId (локализация)"
                  value={r.lineId}
                  onChange={(e) => updateReplyRow(r.key, { lineId: e.target.value })}
                  disabled={!writable}
                />
              </div>
            </li>
          ))}
        </ul>
        <Button type="button" variant="secondary" size="sm" className="mt-1" disabled={!writable} onClick={addReplyRow}>
          + Реплика
        </Button>
      </div>
      <div className="space-y-1">
        <Label className="text-xs">Текст (body), если replies пуст</Label>
        <Textarea className="min-h-[72px] text-xs" value={body} onChange={(e) => setBody(e.target.value)} disabled={!writable} />
      </div>
      <div className="flex items-center gap-2 pt-1">
        <Checkbox
          id={`ga-${doc.id}`}
          checked={graphAnchor}
          onCheckedChange={(c: boolean | 'indeterminate') => setGraphAnchor(c === true)}
          disabled={!writable}
        />
        <Label htmlFor={`ga-${doc.id}`} className="text-xs font-normal">
          Якорь графа
        </Label>
      </div>
      <div className="space-y-1">
        <Label className="text-xs">Говорящий (для одного блока «Текст», если нет списка реплик)</Label>
        <select
          className={cn(nativeSelectClassName, 'h-8 text-xs')}
          value={speaker}
          onChange={(e) => setSpeaker(e.target.value)}
          disabled={!writable}
        >
          <option value="">—</option>
          {characters.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-1">
        <Label className="text-xs">След. узел (линейно)</Label>
        <select
          className={cn(nativeSelectClassName, 'h-8 text-xs')}
          value={nextLinear}
          onChange={(e) => setNextLinear(e.target.value)}
          disabled={!writable}
        >
          <option value="">—</option>
          {dialogueOptions.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-1">
        <Label className="text-xs">Текст кнопки линейного продолжения</Label>
        <p className="mb-1 text-[10px] text-muted-foreground">
          Когда нет ветвления выбором и игрок нажимает «далее» (в т. ч. после реплик ГГ). Пусто — «Далее».
        </p>
        <Input
          className="h-8 text-xs"
          placeholder="Далее"
          value={linearContinueLabel}
          onChange={(e) => setLinearContinueLabel(e.target.value)}
          disabled={!writable}
        />
      </div>
      {err ? <p className="text-xs text-destructive">{err}</p> : null}
      <Button type="button" size="sm" className="mt-2" onClick={() => void save()} disabled={!writable}>
        Сохранить узел
      </Button>
    </div>
  )
}
