'use client'

import { ReactFlowProvider } from 'reactflow'

import { useCallback, useEffect, useMemo, useState } from 'react'

import type { GraphSnapshot } from '@/domain/graph-draft.types'
import { filterGraphSnapshot, filterGraphSnapshotByChapter } from '@/domain/filterGraphSnapshot'
import { editorJson, mergeEditorAuthHeaders, payloadRead, PAYLOAD_JWT_STORAGE_KEY } from '@/lib/editorClient'
import { loadGraphSnapshot } from '@/lib/loadGraphSnapshot'
import { getPayloadBaseUrl } from '@/lib/payloadUrl'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { nativeSelectClassName } from '@/components/ui/form-native'
import { Separator } from '@/components/ui/separator'
import { CharactersModal } from '@/features/modals/CharactersModal'
import { LogicModal } from '@/features/modals/LogicModal'
import { StoryPreviewModal } from '@/features/modals/StoryPreviewModal'
import { StoryStructureModal } from '@/features/modals/StoryStructureModal'
import { GraphCanvas } from '@/features/graph/GraphCanvas'
import { ModeToolbar } from '@/features/panels/ModeToolbar'
import { PropertyPanel } from '@/features/panels/PropertyPanel'
import { ValidationPanel } from '@/features/panels/ValidationPanel'
import { BookOpen, Play, RefreshCw } from 'lucide-react'
import { cn } from '@/lib/utils'

import { useEditorUiState } from './useEditorUiState'

const emptySnapshot: GraphSnapshot = {
  scenes: [],
  transitions: [],
  dialogueNodes: [],
  characters: [],
  skillDefinitions: [],
  flagDefinitions: [],
  conditionGroups: [],
  conditions: [],
  effects: [],
}

type ChapterOpt = { id: string; title: string }
type StoryOpt = { id: string; title: string }

export function EditorShell() {
  const { mode, selected, setMode, setSelected } = useEditorUiState()
  const [snapshot, setSnapshot] = useState<GraphSnapshot>(emptySnapshot)
  const [storyFilter, setStoryFilter] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [writable, setWritable] = useState(false)
  const [authHint, setAuthHint] = useState<string | null>(null)
  const [chapters, setChapters] = useState<ChapterOpt[]>([])
  const [stories, setStories] = useState<StoryOpt[]>([])
  const [chapterPick, setChapterPick] = useState('')
  const [toolbarErr, setToolbarErr] = useState<string | null>(null)
  const [structureOpen, setStructureOpen] = useState(false)
  const [charactersOpen, setCharactersOpen] = useState(false)
  const [logicOpen, setLogicOpen] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)

  const base = useMemo(() => getPayloadBaseUrl(), [])

  /** Вся выбранная история: предпросмотр, валидация контента истории. */
  const storyScopedSnapshot = useMemo(
    () => filterGraphSnapshot(snapshot, storyFilter),
    [snapshot, storyFilter],
  )

  /** Канвас и инспектор: только текущая глава (+ мосты в другие главы по переходам). */
  const canvasSnapshot = useMemo(() => {
    if (!chapterPick) return storyScopedSnapshot
    return filterGraphSnapshotByChapter(storyScopedSnapshot, chapterPick)
  }, [storyScopedSnapshot, chapterPick])

  const previewStoryLabel = useMemo(() => {
    if (!storyFilter) return null
    return stories.find((s) => s.id === storyFilter)?.title ?? storyFilter
  }, [stories, storyFilter])

  useEffect(() => {
    setSelected(null)
  }, [storyFilter, chapterPick, setSelected])

  const refresh = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    const { snapshot: next, error } = await loadGraphSnapshot()
    setSnapshot(next)
    if (error) setLoadError(error)
    setLoading(false)
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const hash = window.location.hash
    if (hash.startsWith('#payload_jwt=')) {
      const raw = hash.slice('#payload_jwt='.length)
      try {
        const token = decodeURIComponent(raw)
        if (token) sessionStorage.setItem(PAYLOAD_JWT_STORAGE_KEY, token)
      } catch {
        /* ignore malformed hash */
      }
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
    }
  }, [])

  useEffect(() => {
    void (async () => {
      try {
        const st = await fetch('/api/editor/status', { headers: mergeEditorAuthHeaders() })
        const j = (await st.json()) as { writable: boolean; hint?: string | null }
        setWritable(Boolean(j.writable))
        setAuthHint(typeof j.hint === 'string' && j.hint ? j.hint : null)
      } catch {
        setWritable(false)
      }
    })()
  }, [])

  const reloadStoriesList = useCallback(async () => {
    try {
      const stR = await payloadRead('stories?limit=100&depth=0')
      if (!stR.ok) return
      const stJ = (await stR.json()) as { docs: { id: string; title?: string }[] }
      setStories(stJ.docs.map((d) => ({ id: d.id, title: d.title ?? d.id })))
    } catch {
      setStories([])
    }
  }, [])

  useEffect(() => {
    void reloadStoriesList()
  }, [reloadStoriesList])

  useEffect(() => {
    if (stories.length === 0) {
      setStoryFilter('')
      return
    }
    setStoryFilter((prev) => {
      if (prev && stories.some((s) => s.id === prev)) return prev
      return stories[0].id
    })
  }, [stories])

  useEffect(() => {
    let cancelled = false
    if (!storyFilter) {
      setChapters([])
      return
    }
    void (async () => {
      try {
        const url = `chapters?limit=200&depth=0&where[story][equals]=${encodeURIComponent(storyFilter)}`
        const chR = await payloadRead(url)
        if (!chR.ok) return
        const chJ = (await chR.json()) as { docs: { id: string; title?: string }[] }
        if (cancelled) return
        setChapters(chJ.docs.map((d) => ({ id: d.id, title: d.title ?? d.id })))
      } catch {
        /* ignore */
      }
    })()
    return () => {
      cancelled = true
    }
  }, [storyFilter])

  useEffect(() => {
    if (chapters.length === 0) {
      setChapterPick('')
      return
    }
    if (!chapterPick || !chapters.some((c) => c.id === chapterPick)) {
      setChapterPick(chapters[0].id)
    }
  }, [chapters, chapterPick])

  const validationIssues = useMemo(() => {
    if (loadError) {
      return [{ level: 'error' as const, code: 'FETCH', message: loadError }]
    }
    if (snapshot.scenes.length === 0) {
      return [
        {
          level: 'warn' as const,
          code: 'EMPTY',
          message: 'Нет сцен. Seed, «Структура» или кнопка +Сцена.',
        },
      ]
    }
    return []
  }, [loadError, snapshot.scenes.length])

  const onGraphChanged = useCallback(() => refresh(), [refresh])

  const onSaved = useCallback(() => {
    void refresh()
  }, [refresh])

  const onEntityRemoved = useCallback(() => {
    setSelected(null)
    void refresh()
  }, [refresh, setSelected])

  const onDataChanged = useCallback(() => {
    void refresh()
    void reloadStoriesList()
  }, [refresh, reloadStoriesList])

  const addScene = useCallback(async () => {
    if (!writable || !chapterPick) return
    setToolbarErr(null)
    try {
      await editorJson<{ id: string }>('/api/editor/scenes', {
        method: 'POST',
        body: JSON.stringify({ chapterId: chapterPick }),
      })
      await refresh()
    } catch (e) {
      setToolbarErr(e instanceof Error ? e.message : String(e))
    }
  }, [writable, chapterPick, refresh])

  return (
    <div className="flex h-screen flex-col bg-background">
      <header className="border-b bg-muted/25">
        <div className="flex flex-col gap-2.5 px-3 py-2.5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <ModeToolbar mode={mode} onModeChange={setMode} />
            <div className="flex flex-wrap items-center justify-end gap-2">
              {loading ? (
                <Badge variant="secondary" className="text-xs">
                  Загрузка…
                </Badge>
              ) : null}
              {!writable ? (
                <div className="flex max-w-md flex-col gap-0.5 text-xs text-amber-900 dark:text-amber-100">
                  <span>
                    Только просмотр.{' '}
                    <a href={`${base}/bridge-editor`} className="font-medium text-primary underline-offset-4 hover:underline">
                      Войти через CMS
                    </a>
                  </span>
                  {authHint ? (
                    <span className="text-[11px] leading-snug text-amber-800/90 dark:text-amber-200/90" title={authHint}>
                      {authHint.length > 72 ? `${authHint.slice(0, 72)}…` : authHint}
                    </span>
                  ) : null}
                </div>
              ) : (
                <Badge variant="success" className="text-xs">
                  Запись
                </Badge>
              )}
              <abbr
                title={base}
                className="hidden cursor-help border-b border-dotted border-muted-foreground/50 text-[10px] text-muted-foreground sm:inline"
              >
                API
              </abbr>
              <details className="group relative">
                <summary className="flex cursor-pointer list-none items-center gap-1 text-xs text-muted-foreground hover:text-foreground [&::-webkit-details-marker]:hidden">
                  <BookOpen className="size-3.5 shrink-0" />
                  Связи на графе
                </summary>
                <div className="absolute right-0 z-50 mt-1 w-[min(22rem,calc(100vw-2rem))] space-y-2 rounded-md border bg-card p-3 text-[11px] leading-snug text-card-foreground shadow-md">
                  <p className="m-0">
                    <strong>Между сценами</strong> — от <strong>синей</strong> точки снизу карточки к{' '}
                    <strong>серой</strong> сверху другой сцены (финал ветки — фиолетовый акцент). При выборе главы
                    сцены из других глав показываются как <strong>мосты</strong>:{' '}
                    <strong className="text-amber-800 dark:text-amber-200">янтарь, пунктир</strong> — переход{' '}
                    <em>в</em> другую главу; <strong className="text-cyan-800 dark:text-cyan-200">бирюза, пунктир</strong>{' '}
                    — переход <em>из</em> другой главы; оба стиля — если узел и вход, и выход.
                  </p>
                  <p className="m-0">
                    <strong>От выбора</strong> — <strong>голубая</strong> точка на мини-карточке выбора;{' '}
                    <strong>серая</strong> слева у узла — вход в реплику. Нижняя синяя точка сцены — выборы на якоре «ветки
                    графа».
                  </p>
                  <p className="m-0">
                    <strong>Внутри сцены</strong> — зелёная полоса «далее без выбора» задаётся полем{' '}
                    <code className="rounded bg-muted px-0.5">nextLinearNode</code>; ветки совпадают с рёбрами на канвасе.
                    Детали — в инспекторе справа.
                  </p>
                  <p className="m-0">
                    <strong>Глава</strong> — на канвасе только сцены выбранной главы. Если из неё есть переход в другую
                    главу, целевая сцена тоже появится (мост). Переключите главу, чтобы править остальной граф.
                  </p>
                </div>
              </details>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 gap-1 px-2"
                disabled={loading}
                onClick={() => void refresh()}
                title="Перезагрузить граф с сервера"
              >
                <RefreshCw className={cn('size-3.5', loading && 'animate-spin')} />
                <span className="hidden sm:inline">Обновить</span>
              </Button>
            </div>
          </div>

          <div className="flex flex-col gap-2 border-t border-border/60 pt-2.5 lg:flex-row lg:flex-wrap lg:items-end lg:gap-x-4 lg:gap-y-2">
            <div className="flex flex-wrap items-end gap-3">
              <div className="flex flex-col gap-1">
                <Label htmlFor="editor-story-filter" className="text-[11px] font-normal text-muted-foreground">
                  История
                </Label>
                <select
                  id="editor-story-filter"
                  className={cn(nativeSelectClassName, 'h-8 min-w-[11rem] text-sm')}
                  value={storyFilter}
                  disabled={loading || stories.length === 0}
                  onChange={(e) => setStoryFilter(e.target.value)}
                >
                  {stories.length === 0 ? (
                    <option value="">Нет историй</option>
                  ) : (
                    stories.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title}
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>

            <Separator orientation="vertical" className="hidden h-8 lg:block" />

            <div className="flex flex-wrap items-center gap-1.5">
              <Button type="button" variant="secondary" size="sm" className="h-8" onClick={() => setStructureOpen(true)}>
                Структура
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="h-8"
                disabled={!storyFilter}
                onClick={() => setCharactersOpen(true)}
              >
                Персонажи
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="h-8"
                disabled={!storyFilter}
                onClick={() => setLogicOpen(true)}
              >
                Логика
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="h-8 gap-1"
                disabled={!storyFilter || storyScopedSnapshot.scenes.length === 0}
                onClick={() => setPreviewOpen(true)}
                title={!storyFilter ? 'Нет выбранной истории' : undefined}
              >
                <Play className="size-3.5" />
                Предпросмотр
              </Button>
            </div>

            <Separator orientation="vertical" className="hidden h-8 lg:block" />

            <div className="flex flex-wrap items-end gap-3">
              <div className="flex flex-col gap-1">
                <Label htmlFor="editor-chapter-pick" className="text-[11px] font-normal text-muted-foreground">
                  Глава на канвасе
                </Label>
                <select
                  id="editor-chapter-pick"
                  className={cn(nativeSelectClassName, 'h-8 min-w-[10rem] text-sm')}
                  value={chapterPick}
                  disabled={!storyFilter || chapters.length === 0}
                  onChange={(e) => setChapterPick(e.target.value)}
                  title="Канвас и +Сцена относятся к этой главе"
                >
                  {chapters.length === 0 ? (
                    <option value="">Нет глав — «Структура»</option>
                  ) : (
                    chapters.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <Button
                type="button"
                size="sm"
                className="h-8"
                disabled={!writable || !chapterPick}
                onClick={() => void addScene()}
              >
                + Сцена
              </Button>
            </div>

            {toolbarErr ? (
              <Badge variant="destructive" className="max-w-full whitespace-normal text-xs">
                {toolbarErr}
              </Badge>
            ) : null}
          </div>
        </div>
      </header>

      <StoryStructureModal
        open={structureOpen}
        onClose={() => setStructureOpen(false)}
        writable={writable}
        selectedStoryId={storyFilter || null}
        onPickStory={(id) => setStoryFilter(id)}
        onChanged={onDataChanged}
      />
      <CharactersModal
        open={charactersOpen}
        onClose={() => setCharactersOpen(false)}
        writable={writable}
        storyId={storyFilter}
        onChanged={onDataChanged}
      />
      <LogicModal
        open={logicOpen}
        onClose={() => setLogicOpen(false)}
        writable={writable}
        storyId={storyFilter}
        onChanged={onDataChanged}
      />
      <StoryPreviewModal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        snapshot={storyScopedSnapshot}
        storyLabel={previewStoryLabel}
      />

      <div className="flex min-h-0 flex-1">
        <main className="min-w-0 flex-1">
          {mode === 'graph' && (
            <ReactFlowProvider>
              <GraphCanvas
                snapshot={canvasSnapshot}
                selected={selected}
                onSelectEntity={setSelected}
                onGraphChanged={onGraphChanged}
                writable={writable}
              />
            </ReactFlowProvider>
          )}
          {mode === 'validation' && (
            <ValidationPanel
              issues={validationIssues}
              onFocusEntity={(entityId) => {
                setMode('graph')
                setSelected({ kind: 'scene', id: entityId })
              }}
            />
          )}
        </main>
        {mode === 'graph' && (
          <PropertyPanel
            selected={selected}
            snapshot={canvasSnapshot}
            writable={writable}
            onSaved={onSaved}
            onDeleted={onEntityRemoved}
          />
        )}
      </div>
    </div>
  )
}
