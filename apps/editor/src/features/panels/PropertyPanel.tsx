'use client'

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'

import type { SelectedGraphEntity } from '@/domain/editor-ui.types'
import type { GraphSnapshot } from '@/domain/graph-draft.types'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { nativeSelectClassName } from '@/components/ui/form-native'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { DialogueNodesSection } from '@/features/panels/DialogueNodesSection'
import { editorJson, payloadRead } from '@/lib/editorClient'
import { getPayloadBaseUrl } from '@/lib/payloadUrl'
import { cn } from '@/lib/utils'

type PropertyPanelProps = {
  selected: SelectedGraphEntity
  snapshot: GraphSnapshot
  writable: boolean
  onSaved?: () => void
  /** После удаления документа — сброс выделения и обновление графа */
  onDeleted?: () => void
}

function relId(v: unknown): string {
  if (v == null) return ''
  if (typeof v === 'string' || typeof v === 'number') return String(v)
  if (typeof v === 'object' && v !== null && 'id' in v) return String((v as { id: string }).id)
  return ''
}

function storyIdForChoice(snapshot: GraphSnapshot, choiceId: string): string | undefined {
  const t = snapshot.transitions.find((x) => x.id === choiceId)
  if (!t) return undefined
  return snapshot.scenes.find((s) => s.id === t.sourceSceneId)?.storyId
}

type SceneDoc = {
  id: string
  title?: string
  slug?: string
  isChapterEntry?: boolean
  isEnding?: boolean
  epilogue?: string | null
  _status?: string
  chapter?: { id?: string; title?: string; story?: unknown } | string
  entryConditionGroup?: unknown
  onEnterEffects?: unknown
  background?: unknown
}

type ChoiceTransitionDoc = {
  id?: string
  editorLabel?: string | null
  targetScene?: unknown
  targetDialogueNode?: unknown
}

type ChoiceDoc = {
  id: string
  label?: string
  dialogueNode?: unknown
  conditionGroup?: unknown
  transition?: ChoiceTransitionDoc | string
}

export function PropertyPanel({ selected, snapshot, writable, onSaved, onDeleted }: PropertyPanelProps) {
  const base = getPayloadBaseUrl()

  if (!selected) {
    return (
      <aside className="flex h-full w-[400px] shrink-0 flex-col border-l bg-muted/10 p-4 text-sm text-muted-foreground">
        <p className="m-0">
          Выберите узел или ребро. Истории, главы, персонажи и логика — в шапке. Для записи нужен{' '}
          <code className="rounded bg-muted px-1 py-0.5 text-xs">PAYLOAD_API_KEY</code> или вход через CMS.
        </p>
      </aside>
    )
  }

  if (selected.kind === 'scene') {
    return (
      <SceneFields
        key={selected.id}
        base={base}
        id={selected.id}
        writable={writable}
        onSaved={onSaved}
        onDeleted={onDeleted}
      />
    )
  }

  return (
    <ChoiceFields
      key={selected.id}
      base={base}
      id={selected.id}
      snapshot={snapshot}
      writable={writable}
      onSaved={onSaved}
      onDeleted={onDeleted}
    />
  )
}

function SceneFields({
  base,
  id,
  writable,
  onSaved,
  onDeleted,
}: {
  base: string
  id: string
  writable: boolean
  onSaved?: () => void
  onDeleted?: () => void
}) {
  const [doc, setDoc] = useState<SceneDoc | null>(null)
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [isChapterEntry, setIsChapterEntry] = useState(false)
  const [isEnding, setIsEnding] = useState(false)
  const [epilogue, setEpilogue] = useState('')
  const [status, setStatus] = useState<'draft' | 'published'>('draft')
  const [chapterId, setChapterId] = useState('')
  const [entryGroupId, setEntryGroupId] = useState('')
  const [effectIds, setEffectIds] = useState<string[]>([])
  const [backgroundId, setBackgroundId] = useState('')
  const [storyId, setStoryId] = useState<string | null>(null)
  const [chapters, setChapters] = useState<{ id: string; title: string }[]>([])
  const [groups, setGroups] = useState<{ id: string; name: string }[]>([])
  const [effects, setEffects] = useState<{ id: string; name: string }[]>([])
  const [characters, setCharacters] = useState<{ id: string; name: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setErr(null)
    void (async () => {
      try {
        const r = await payloadRead(`scenes/${encodeURIComponent(id)}?depth=2`)
        if (!r.ok) throw new Error(await r.text())
        const j = (await r.json()) as SceneDoc
        if (cancelled) return
        setDoc(j)
        setTitle(j.title ?? '')
        setSlug(j.slug ?? '')
        setIsChapterEntry(Boolean(j.isChapterEntry))
        setIsEnding(Boolean(j.isEnding))
        setEpilogue(typeof j.epilogue === 'string' ? j.epilogue : '')
        setStatus(j._status === 'published' ? 'published' : 'draft')
        setChapterId(relId(j.chapter))
        const sid = relId(
          typeof j.chapter === 'object' && j.chapter !== null ? (j.chapter as { story?: unknown }).story : null,
        )
        setStoryId(sid || null)
        setEntryGroupId(relId(j.entryConditionGroup))
        const rawFx = j.onEnterEffects
        const fxArr = Array.isArray(rawFx) ? rawFx.map((x) => relId(x)).filter(Boolean) : []
        setEffectIds(fxArr)
        setBackgroundId(relId(j.background))

        if (sid) {
          const [chR, gR, eR, cR] = await Promise.all([
            payloadRead(`chapters?limit=100&where[story][equals]=${encodeURIComponent(sid)}`),
            payloadRead(`condition-groups?limit=200&where[story][equals]=${encodeURIComponent(sid)}`),
            payloadRead(`effects?limit=200&where[story][equals]=${encodeURIComponent(sid)}`),
            payloadRead(`characters?limit=200&where[story][equals]=${encodeURIComponent(sid)}`),
          ])
          if (chR.ok) {
            const cj = (await chR.json()) as { docs: { id: string; title?: string }[] }
            if (!cancelled) {
              setChapters(cj.docs.map((c) => ({ id: c.id, title: c.title ?? c.id })))
            }
          }
          if (gR.ok) {
            const gj = (await gR.json()) as { docs: { id: string; internalName?: string }[] }
            if (!cancelled) {
              setGroups(gj.docs.map((g) => ({ id: g.id, name: g.internalName ?? g.id })))
            }
          }
          if (eR.ok) {
            const ej = (await eR.json()) as { docs: { id: string; internalName?: string }[] }
            if (!cancelled) {
              setEffects(ej.docs.map((e) => ({ id: e.id, name: e.internalName ?? e.id })))
            }
          }
          if (cR.ok) {
            const chj = (await cR.json()) as { docs: { id: string; name?: string }[] }
            if (!cancelled) {
              setCharacters(chj.docs.map((c) => ({ id: c.id, name: c.name ?? c.id })))
            }
          }
        } else {
          setChapters([])
          setGroups([])
          setEffects([])
          setCharacters([])
        }
      } catch (e) {
        if (!cancelled) setErr(e instanceof Error ? e.message : String(e))
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [base, id])

  const toggleEffect = (eid: string) => {
    setEffectIds((prev) => (prev.includes(eid) ? prev.filter((x) => x !== eid) : [...prev, eid]))
  }

  const save = useCallback(async () => {
    if (!writable) return
    setErr(null)
    try {
      await editorJson(`/api/editor/scenes/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title,
          slug,
          isChapterEntry,
          isEnding,
          epilogue: epilogue.trim() ? epilogue : null,
          _status: status,
          chapter: chapterId || undefined,
          entryConditionGroup: entryGroupId || null,
          onEnterEffects: effectIds,
          background: backgroundId || null,
        }),
      })
      onSaved?.()
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    }
  }, [
    writable,
    id,
    title,
    slug,
    isChapterEntry,
    isEnding,
    epilogue,
    status,
    chapterId,
    entryGroupId,
    effectIds,
    backgroundId,
    onSaved,
  ])

  const remove = useCallback(async () => {
    if (!writable || !window.confirm('Удалить сцену и все узлы диалога / выборы на ней?')) return
    setErr(null)
    try {
      await editorJson(`/api/editor/scenes/${encodeURIComponent(id)}`, { method: 'DELETE' })
      onDeleted?.()
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    }
  }, [writable, id, onDeleted])

  if (loading) {
    return (
      <Aside>
        <p className="text-muted-foreground">Загрузка…</p>
      </Aside>
    )
  }
  if (err && !doc) {
    return (
      <Aside destructive>
        <p className="m-0">{err}</p>
      </Aside>
    )
  }

  return (
    <Aside>
      <h2 className="text-base font-semibold leading-none">Сцена</h2>
      <p className="text-xs text-muted-foreground">id: {id}</p>
      <Separator className="my-3" />
      <div className="space-y-2">
        <Label htmlFor={`scene-ch-${id}`}>Глава</Label>
        <select
          id={`scene-ch-${id}`}
          className={nativeSelectClassName}
          value={chapterId}
          onChange={(e) => setChapterId(e.target.value)}
          disabled={!writable || chapters.length === 0}
        >
          {chapters.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-2 pt-3">
        <Label htmlFor={`scene-title-${id}`}>Заголовок</Label>
        <Input
          id={`scene-title-${id}`}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          disabled={!writable}
        />
      </div>
      <div className="space-y-2 pt-3">
        <Label htmlFor={`scene-slug-${id}`}>Slug</Label>
        <Input id={`scene-slug-${id}`} value={slug} onChange={(e) => setSlug(e.target.value)} disabled={!writable} />
      </div>
      <div className="space-y-2 pt-3">
        <Label htmlFor={`scene-bg-${id}`}>Фон (media id)</Label>
        <Input
          id={`scene-bg-${id}`}
          value={backgroundId}
          onChange={(e) => setBackgroundId(e.target.value)}
          disabled={!writable}
          placeholder="id из Media"
        />
      </div>
      <div className="space-y-2 pt-3">
        <Label htmlFor={`scene-eg-${id}`}>Условие входа (группа)</Label>
        <select
          id={`scene-eg-${id}`}
          className={nativeSelectClassName}
          value={entryGroupId}
          onChange={(e) => setEntryGroupId(e.target.value)}
          disabled={!writable}
        >
          <option value="">— нет —</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-2 pt-3">
        <Label className="text-xs">Эффекты при входе</Label>
        <ScrollArea className="h-[120px] rounded-md border p-2">
          <div className="flex flex-col gap-2 pr-3">
            {effects.map((e) => (
              <div key={e.id} className="flex items-center gap-2">
                <Checkbox
                  id={`fx-${id}-${e.id}`}
                  checked={effectIds.includes(e.id)}
                  onCheckedChange={(_c: boolean | 'indeterminate') => toggleEffect(e.id)}
                  disabled={!writable}
                />
                <Label htmlFor={`fx-${id}-${e.id}`} className="text-xs font-normal">
                  {e.name}
                </Label>
              </div>
            ))}
          </div>
        </ScrollArea>
      </div>
      <div className="flex items-center gap-2 pt-3">
        <Checkbox
          id={`scene-entry-${id}`}
          checked={isChapterEntry}
          onCheckedChange={(c: boolean | 'indeterminate') => setIsChapterEntry(c === true)}
          disabled={!writable}
        />
        <Label htmlFor={`scene-entry-${id}`} className="font-normal">
          Вход в главу
        </Label>
      </div>
      <div className="flex items-center gap-2 pt-3">
        <Checkbox
          id={`scene-finale-${id}`}
          checked={isEnding}
          onCheckedChange={(c: boolean | 'indeterminate') => setIsEnding(c === true)}
          disabled={!writable}
        />
        <Label htmlFor={`scene-finale-${id}`} className="font-normal">
          Финал ветки (концовка)
        </Label>
      </div>
      {isEnding ? (
        <div className="space-y-2 pt-2">
          <Label htmlFor={`scene-epilogue-${id}`}>Эпилог</Label>
          <Textarea
            id={`scene-epilogue-${id}`}
            className="min-h-[100px]"
            value={epilogue}
            onChange={(e) => setEpilogue(e.target.value)}
            disabled={!writable}
          />
        </div>
      ) : null}
      <div className="space-y-2 pt-3">
        <Label htmlFor={`scene-st-${id}`}>Статус</Label>
        <select
          id={`scene-st-${id}`}
          className={nativeSelectClassName}
          value={status}
          onChange={(e) => setStatus(e.target.value as 'draft' | 'published')}
          disabled={!writable}
        >
          <option value="draft">draft</option>
          <option value="published">published</option>
        </select>
      </div>
      {err ? <p className="pt-2 text-sm text-destructive">{err}</p> : null}
      <div className="flex flex-wrap gap-2 pt-4">
        <Button type="button" onClick={() => void save()} disabled={!writable}>
          Сохранить
        </Button>
        <Button type="button" variant="destructive" onClick={() => void remove()} disabled={!writable}>
          Удалить сцену
        </Button>
      </div>
      <DialogueNodesSection
        sceneId={id}
        writable={writable}
        characters={characters}
        onChanged={() => onSaved?.()}
      />
    </Aside>
  )
}

function ChoiceFields({
  base,
  id,
  snapshot,
  writable,
  onSaved,
  onDeleted,
}: {
  base: string
  id: string
  snapshot: GraphSnapshot
  writable: boolean
  onSaved?: () => void
  onDeleted?: () => void
}) {
  const [label, setLabel] = useState('')
  const [editorLabel, setEditorLabel] = useState('')
  const [transitionId, setTransitionId] = useState<string | null>(null)
  const [targetMode, setTargetMode] = useState<'scene' | 'dialogue'>('scene')
  const [targetSceneId, setTargetSceneId] = useState('')
  const [targetDialogueNodeId, setTargetDialogueNodeId] = useState('')
  const [attachedDialogueNodeId, setAttachedDialogueNodeId] = useState('')
  const [conditionGroupId, setConditionGroupId] = useState('')
  const [groups, setGroups] = useState<{ id: string; name: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState<string | null>(null)

  const choiceStoryId = storyIdForChoice(snapshot, id)

  const sceneOptions = useMemo(
    () => (choiceStoryId ? snapshot.scenes.filter((s) => s.storyId === choiceStoryId) : []),
    [snapshot.scenes, choiceStoryId],
  )
  const dialogueOptions = useMemo(
    () => snapshot.dialogueNodes.filter((d) => sceneOptions.some((s) => s.id === d.sceneId)),
    [snapshot.dialogueNodes, sceneOptions],
  )

  const sourceSceneId = snapshot.transitions.find((x) => x.id === id)?.sourceSceneId
  const dialogueNodesOnSourceScene = useMemo(
    () => (sourceSceneId ? snapshot.dialogueNodes.filter((d) => d.sceneId === sourceSceneId) : []),
    [snapshot.dialogueNodes, sourceSceneId],
  )

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    void (async () => {
      try {
        const r = await payloadRead(`choices/${encodeURIComponent(id)}?depth=2`)
        if (!r.ok) throw new Error(await r.text())
        const j = (await r.json()) as ChoiceDoc
        if (cancelled) return
        setLabel(j.label ?? '')
        setAttachedDialogueNodeId(relId(j.dialogueNode))
        setConditionGroupId(relId(j.conditionGroup))
        const tr = j.transition
        if (typeof tr === 'object' && tr !== null && 'id' in tr && tr.id) {
          const t = tr as ChoiceTransitionDoc
          setTransitionId(String(t.id))
          setEditorLabel(typeof t.editorLabel === 'string' ? t.editorLabel : '')
          const ts = relId(t.targetScene)
          const td = relId(t.targetDialogueNode)
          if (td) {
            setTargetMode('dialogue')
            setTargetDialogueNodeId(td)
            setTargetSceneId('')
          } else {
            setTargetMode('scene')
            setTargetSceneId(ts)
            setTargetDialogueNodeId('')
          }
        } else {
          setTransitionId(typeof tr === 'string' ? tr : null)
          setEditorLabel('')
          setTargetMode('scene')
          setTargetSceneId('')
          setTargetDialogueNodeId('')
        }
        const sid = storyIdForChoice(snapshot, id)
        if (sid) {
          const gr = await payloadRead(
            `condition-groups?limit=200&where[story][equals]=${encodeURIComponent(sid)}`,
          )
          if (gr.ok && !cancelled) {
            const gj = (await gr.json()) as { docs: { id: string; internalName?: string }[] }
            setGroups(gj.docs.map((g) => ({ id: g.id, name: g.internalName ?? g.id })))
          }
        } else {
          setGroups([])
        }
      } catch (e) {
        if (!cancelled) setErr(e instanceof Error ? e.message : String(e))
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [base, id, snapshot])

  const save = useCallback(async () => {
    if (!writable) return
    setErr(null)
    try {
      await editorJson(`/api/editor/choices/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          label,
          dialogueNode: attachedDialogueNodeId || undefined,
          conditionGroup: conditionGroupId || null,
        }),
      })
      if (transitionId) {
        const trPatch =
          targetMode === 'scene'
            ? {
                editorLabel,
                targetScene: targetSceneId || null,
                targetDialogueNode: null,
              }
            : {
                editorLabel,
                targetDialogueNode: targetDialogueNodeId || null,
                targetScene: null,
              }
        await editorJson(`/api/editor/transitions/${encodeURIComponent(transitionId)}`, {
          method: 'PATCH',
          body: JSON.stringify(trPatch),
        })
      }
      onSaved?.()
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    }
  }, [
    writable,
    id,
    label,
    attachedDialogueNodeId,
    transitionId,
    conditionGroupId,
    targetMode,
    targetSceneId,
    targetDialogueNodeId,
    editorLabel,
    onSaved,
  ])

  const remove = useCallback(async () => {
    if (!writable || !window.confirm('Удалить это ребро (choice + transition, если не используется)?'))
      return
    setErr(null)
    try {
      await editorJson(`/api/editor/choices/${encodeURIComponent(id)}`, { method: 'DELETE' })
      onDeleted?.()
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    }
  }, [writable, id, onDeleted])

  if (loading)
    return (
      <Aside>
        <p className="text-muted-foreground">Загрузка…</p>
      </Aside>
    )
  return (
    <Aside>
      <h2 className="text-base font-semibold leading-none">Ребро (Choice → Transition)</h2>
      <p className="text-xs text-muted-foreground">choice id: {id}</p>
      <Separator className="my-3" />
      <div className="space-y-2">
        <Label htmlFor={`ch-dn-${id}`}>Узел диалога (откуда показывается выбор)</Label>
        <select
          id={`ch-dn-${id}`}
          className={nativeSelectClassName}
          value={attachedDialogueNodeId}
          onChange={(e) => setAttachedDialogueNodeId(e.target.value)}
          disabled={!writable || dialogueNodesOnSourceScene.length === 0}
        >
          {dialogueNodesOnSourceScene.map((d) => (
            <option key={d.id} value={d.id}>
              #{d.order} {d.title?.trim() || d.id.slice(-6)}
              {d.graphAnchor ? ' (якорь)' : ''}
            </option>
          ))}
        </select>
        {!sourceSceneId ? (
          <p className="text-xs text-muted-foreground">Нет исходной сцены в снимке графа.</p>
        ) : null}
      </div>
      <div className="space-y-2">
        <Label htmlFor={`ch-lbl-${id}`}>Текст выбора (label)</Label>
        <Input id={`ch-lbl-${id}`} value={label} onChange={(e) => setLabel(e.target.value)} disabled={!writable} />
      </div>
      <div className="space-y-2 pt-3">
        <Label htmlFor={`ch-el-${id}`}>Подпись на графе (transition.editorLabel)</Label>
        <Input
          id={`ch-el-${id}`}
          value={editorLabel}
          onChange={(e) => setEditorLabel(e.target.value)}
          disabled={!writable}
        />
      </div>
      <div className="space-y-2 pt-3">
        <Label htmlFor={`ch-tgt-${id}`}>Куда ведёт выбор</Label>
        <select
          id={`ch-tgt-${id}`}
          className={nativeSelectClassName}
          value={targetMode}
          onChange={(e) => setTargetMode(e.target.value as 'scene' | 'dialogue')}
          disabled={!writable || !transitionId}
        >
          <option value="scene">Другая сцена</option>
          <option value="dialogue">Узел диалога (в т.ч. в этой сцене)</option>
        </select>
        {!transitionId ? (
          <p className="text-xs text-muted-foreground">Нет transition id — сохраните choice в CMS.</p>
        ) : null}
        {targetMode === 'scene' ? (
          <select
            className={nativeSelectClassName}
            value={targetSceneId}
            onChange={(e) => setTargetSceneId(e.target.value)}
            disabled={!writable}
          >
            <option value="">— выберите сцену —</option>
            {sceneOptions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
                {s.isEnding ? ' (финал)' : ''}
              </option>
            ))}
          </select>
        ) : null}
        {targetMode === 'dialogue' ? (
          <select
            className={nativeSelectClassName}
            value={targetDialogueNodeId}
            onChange={(e) => setTargetDialogueNodeId(e.target.value)}
            disabled={!writable}
          >
            <option value="">— выберите узел —</option>
            {dialogueOptions.map((d) => (
              <option key={d.id} value={d.id}>
                {snapshot.scenes.find((x) => x.id === d.sceneId)?.title ?? d.sceneId} · #{d.order}{' '}
                {d.title ?? d.id.slice(-6)}
              </option>
            ))}
          </select>
        ) : null}
      </div>
      <div className="space-y-2 pt-3">
        <Label htmlFor={`ch-cg-${id}`}>Группа условий (видимость выбора)</Label>
        <select
          id={`ch-cg-${id}`}
          className={nativeSelectClassName}
          value={conditionGroupId}
          onChange={(e) => setConditionGroupId(e.target.value)}
          disabled={!writable || !choiceStoryId}
        >
          <option value="">— нет —</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </div>
      {!choiceStoryId ? (
        <p className="pt-2 text-xs text-amber-700 dark:text-amber-400">
          Не удалось определить историю по исходной сцене.
        </p>
      ) : null}
      {err ? <p className="pt-2 text-sm text-destructive">{err}</p> : null}
      <div className="flex flex-wrap gap-2 pt-4">
        <Button type="button" onClick={() => void save()} disabled={!writable}>
          Сохранить
        </Button>
        <Button type="button" variant="destructive" onClick={() => void remove()} disabled={!writable}>
          Удалить ребро
        </Button>
      </div>
    </Aside>
  )
}

function Aside({ children, destructive }: { children: ReactNode; destructive?: boolean }) {
  return (
    <aside className="flex h-full w-[400px] shrink-0 flex-col border-l bg-card/40">
      <ScrollArea className="min-h-0 flex-1">
        <div className={cn('p-4 text-sm', destructive && 'text-destructive')}>{children}</div>
      </ScrollArea>
    </aside>
  )
}
