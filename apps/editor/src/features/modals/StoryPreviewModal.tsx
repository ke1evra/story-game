'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import type { GraphSnapshot, TransitionDraft } from '@/domain/graph-draft.types'
import {
  applySceneOnEnterEffects,
  canEnterScene,
  computeRuntimeAfterTransition,
  filterTransitionsForPreview,
  initialPreviewFrame,
  type PreviewFrame,
} from '@/features/preview/previewRuntime'
import {
  choicesFromDialogueNode,
  dialogueNodeById,
  dialogueNodeLines,
  enterSceneStep,
  implicitNextDialogueNodeByOrder,
  linearNextNode,
  orphanTransitionsForScene,
  sceneById,
  stepAfterTransition,
  type PreviewStep,
} from '@/features/preview/storyPreviewEngine'

type Props = {
  open: boolean
  onClose: () => void
  snapshot: GraphSnapshot
  storyLabel: string | null
}

export function StoryPreviewModal({ open, onClose, snapshot, storyLabel }: Props) {
  const [stack, setStack] = useState<PreviewFrame[]>(() => [initialPreviewFrame(snapshot)])

  const frame = stack[stack.length - 1] ?? initialPreviewFrame(snapshot)
  const step = frame.step

  const reset = useCallback(() => {
    setStack([initialPreviewFrame(snapshot)])
  }, [snapshot])

  useEffect(() => {
    if (!open) return
    setStack([initialPreviewFrame(snapshot)])
  }, [open, snapshot])

  const pop = useCallback(() => {
    setStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev))
  }, [])

  const goTransition = useCallback(
    (t: TransitionDraft) => {
      setStack((prev) => {
        const cur = prev[prev.length - 1]
        if (!cur) return prev
        const sourceSceneId =
          cur.step.kind === 'dialogue' || cur.step.kind === 'hub' ? cur.step.sceneId : undefined
        const rt = computeRuntimeAfterTransition(snapshot, sourceSceneId, t, cur.runtime)
        const nextStep = stepAfterTransition(snapshot, t)
        if (!nextStep) return prev
        return [...prev, { step: nextStep, runtime: rt }]
      })
    },
    [snapshot],
  )

  const pushStepSameRuntime = useCallback((s: PreviewStep) => {
    setStack((prev) => {
      const cur = prev[prev.length - 1]
      if (!cur) return prev
      return [...prev, { step: s, runtime: cur.runtime }]
    })
  }, [])

  if (!open) return null

  const sceneTitle = (id: string) => sceneById(snapshot, id)?.title ?? id

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal
      aria-labelledby="story-preview-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <Card className="max-h-[min(640px,90vh)] w-full max-w-lg overflow-hidden border-2 shadow-xl">
        <CardContent className="flex max-h-[min(640px,90vh)] flex-col gap-3 p-4 sm:p-5">
          <div className="flex shrink-0 items-start justify-between gap-2 border-b border-border pb-3">
            <div>
              <h2 id="story-preview-title" className="text-base font-semibold leading-tight">
                Предпросмотр
              </h2>
              {storyLabel ? (
                <p className="mt-0.5 text-xs text-muted-foreground">{storyLabel}</p>
              ) : (
                <p className="mt-0.5 text-xs text-amber-800 dark:text-amber-200">
                  В шапке не выбрана история или нет сцен — обновите граф.
                </p>
              )}
              <p className="mt-1.5 text-[11px] leading-snug text-muted-foreground">
                Учитываются условия на выборах, вход в сцену и эффекты при входе (навыки, флаги, отношения).
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap justify-end gap-1">
              {stack.length > 1 ? (
                <Button type="button" variant="outline" size="sm" onClick={pop}>
                  Назад
                </Button>
              ) : null}
              <Button type="button" variant="secondary" size="sm" onClick={reset}>
                С начала
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={onClose}>
                Закрыть
              </Button>
            </div>
          </div>

          <PreviewStateBar snapshot={snapshot} runtime={frame.runtime} />

          <div className="min-h-0 flex-1 overflow-y-auto text-sm">
            {!storyLabel || snapshot.scenes.length === 0 ? (
              <p className="text-muted-foreground">
                Нет данных для предпросмотра. Укажите историю и обновите граф.
              </p>
            ) : step.kind === 'pick_entry' ? (
              <div className="space-y-3">
                <p className="leading-relaxed text-foreground">{step.prompt}</p>
                <div className="flex flex-col gap-2">
                  {step.scenes.map((s) => (
                    <Button
                      key={s.id}
                      type="button"
                      variant="default"
                      className="h-auto min-h-11 justify-start whitespace-normal py-2.5 text-left text-sm"
                      onClick={() => {
                        setStack((prev) => {
                          const cur = prev[prev.length - 1]
                          if (!cur) return prev
                          if (!canEnterScene(snapshot, cur.runtime, s.id)) {
                            return [
                              ...prev,
                              {
                                step: {
                                  kind: 'blocked',
                                  message: `Сейчас нельзя войти в сцену «${s.title}» — не выполнены условия входа (навыки / флаги / отношения).`,
                                },
                                runtime: cur.runtime,
                              },
                            ]
                          }
                          const rt = applySceneOnEnterEffects(snapshot, cur.runtime, s.id)
                          return [...prev, { step: enterSceneStep(snapshot, s.id), runtime: rt }]
                        })
                      }}
                    >
                      <span className="font-medium">{s.title}</span>
                      {s.isChapterEntry ? (
                        <span className="mt-0.5 block text-xs font-normal opacity-90">Вход в главу</span>
                      ) : null}
                    </Button>
                  ))}
                </div>
              </div>
            ) : step.kind === 'blocked' ? (
              <div className="space-y-3">
                <p className="text-amber-900 dark:text-amber-100">{step.message}</p>
                <p className="text-xs text-muted-foreground">
                  Подсказка: проверьте граф сцены — от нижней точки сцены можно вести выборы без привязки к реплике
                  (якорь «ветки графа»), либо начните цепочку с узла с минимальным порядком в сцене.
                </p>
              </div>
            ) : step.kind === 'hub' ? (
              <HubView
                snapshot={snapshot}
                sceneId={step.sceneId}
                sceneTitle={sceneTitle(step.sceneId)}
                runtime={frame.runtime}
                onPickTransition={goTransition}
              />
            ) : step.kind === 'dialogue' ? (
              <DialogueView
                snapshot={snapshot}
                sceneId={step.sceneId}
                nodeId={step.nodeId}
                sceneTitle={sceneTitle(step.sceneId)}
                runtime={frame.runtime}
                onPickTransition={goTransition}
                onLinearNext={(nextId) =>
                  pushStepSameRuntime({ kind: 'dialogue', sceneId: step.sceneId, nodeId: nextId })
                }
              />
            ) : step.kind === 'finale' ? (
              <div className="space-y-3">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Финал</p>
                <p className="text-lg font-semibold">
                  {sceneById(snapshot, step.sceneId)?.title ?? step.sceneId}
                </p>
                {(sceneById(snapshot, step.sceneId)?.epilogue ?? '').trim() ? (
                  <p className="whitespace-pre-wrap leading-relaxed text-foreground">
                    {sceneById(snapshot, step.sceneId)?.epilogue}
                  </p>
                ) : (
                  <p className="text-muted-foreground">Эпилог не задан — добавьте текст в инспекторе сцены.</p>
                )}
                <p className="text-muted-foreground">Вы дошли до конца этой ветки.</p>
              </div>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function PreviewStateBar({
  snapshot,
  runtime,
}: {
  snapshot: GraphSnapshot
  runtime: PreviewFrame['runtime']
}) {
  const skills = snapshot.skillDefinitions
  const flags = snapshot.flagDefinitions
  if (skills.length === 0 && flags.length === 0) return null

  return (
    <div className="shrink-0 space-y-2 rounded-md border border-border/80 bg-muted/20 px-3 py-2 text-[11px]">
      {skills.length > 0 ? (
        <div>
          <p className="m-0 mb-1 font-medium text-muted-foreground">Навыки</p>
          <ul className="m-0 list-none space-y-1 p-0">
            {skills
              .slice()
              .sort((a, b) => a.label.localeCompare(b.label, 'ru'))
              .map((s) => {
                const v = runtime.skills[s.id] ?? 0
                const pct = s.maxLevel > 0 ? Math.round((v / s.maxLevel) * 100) : 0
                return (
                  <li key={s.id} className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 truncate text-foreground">{s.label}</span>
                    <span className="shrink-0 tabular-nums text-muted-foreground">
                      {v} / {s.maxLevel}
                    </span>
                    <span
                      className="h-1.5 w-16 shrink-0 overflow-hidden rounded-full bg-muted"
                      title={`${pct}%`}
                    >
                      <span
                        className="block h-full rounded-full bg-primary/80"
                        style={{ width: `${pct}%` }}
                      />
                    </span>
                  </li>
                )
              })}
          </ul>
        </div>
      ) : null}
      {flags.length > 0 ? (
        <div className={skills.length > 0 ? 'border-t border-border/60 pt-2' : ''}>
          <p className="m-0 mb-1 font-medium text-muted-foreground">Флаги</p>
          <ul className="m-0 flex flex-wrap gap-x-3 gap-y-1 p-0">
            {flags.map((f) => (
              <li key={f.id} className="text-foreground">
                <span className="text-muted-foreground">{f.label}:</span>{' '}
                {runtime.flags[f.id] ? 'да' : 'нет'}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}

function HubView({
  snapshot,
  sceneId,
  sceneTitle,
  runtime,
  onPickTransition,
}: {
  snapshot: GraphSnapshot
  sceneId: string
  sceneTitle: string
  runtime: PreviewFrame['runtime']
  onPickTransition: (t: TransitionDraft) => void
}) {
  const orphans = useMemo(() => orphanTransitionsForScene(snapshot, sceneId), [snapshot, sceneId])
  const visible = useMemo(
    () => filterTransitionsForPreview(snapshot, runtime, orphans),
    [snapshot, runtime, orphans],
  )

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Сцена</p>
        <p className="text-lg font-semibold leading-snug">{sceneTitle}</p>
      </div>
      <p className="m-0 text-sm leading-relaxed text-muted-foreground">Выберите, как продолжить.</p>
      {visible.length === 0 ? (
        <p className="text-sm text-amber-800 dark:text-amber-200">
          Нет доступных веток при текущем состоянии (проверьте условия на выборах).
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {visible.map((t) => (
            <Button
              key={t.id}
              type="button"
              variant="secondary"
              className="h-auto min-h-11 justify-start whitespace-normal py-2.5 text-left text-sm"
              onClick={() => onPickTransition(t)}
            >
              {t.label?.trim() || t.editorLabel?.trim() || 'Выбор'}
            </Button>
          ))}
        </div>
      )}
    </div>
  )
}

function DialogueView({
  snapshot,
  sceneId,
  nodeId,
  sceneTitle,
  runtime,
  onPickTransition,
  onLinearNext,
}: {
  snapshot: GraphSnapshot
  sceneId: string
  nodeId: string
  sceneTitle: string
  runtime: PreviewFrame['runtime']
  onPickTransition: (t: TransitionDraft) => void
  onLinearNext: (nextId: string) => void
}) {
  const dn = dialogueNodeById(snapshot, nodeId)
  const lines = dn ? dialogueNodeLines(dn, snapshot) : []
  const rawChoices = useMemo(
    () => choicesFromDialogueNode(snapshot, sceneId, nodeId),
    [snapshot, sceneId, nodeId],
  )
  const choices = useMemo(
    () => filterTransitionsForPreview(snapshot, runtime, rawChoices),
    [snapshot, runtime, rawChoices],
  )
  const linearNxt = useMemo(() => linearNextNode(snapshot, sceneId, nodeId), [snapshot, sceneId, nodeId])
  const orderNxt = useMemo(() => {
    if (linearNxt) return undefined
    if (choices.length > 0) return undefined
    return implicitNextDialogueNodeByOrder(snapshot, sceneId, nodeId)
  }, [snapshot, sceneId, nodeId, linearNxt, choices.length])

  const advanceTarget = linearNxt ?? orderNxt
  const advanceButtonLabel = (dn?.linearContinueLabel ?? '').trim() || 'Далее'

  if (!dn) {
    return <p className="text-destructive">Реплика не найдена в данных графа.</p>
  }

  return (
    <div className="space-y-3">
      <div>
        <p className="text-[11px] text-muted-foreground">{sceneTitle}</p>
        <p className="text-base font-semibold leading-snug">{dn.title?.trim() || `Реплика ${dn.order}`}</p>
      </div>
      <div className="rounded-md border border-border/80 bg-muted/30 px-3 py-2.5">
        {lines.length > 0 ? (
          <ul className="m-0 list-none space-y-3 p-0">
            {lines.map((line, i) => (
              <li key={i} className="border-b border-border/40 pb-3 last:border-b-0 last:pb-0">
                <p className="m-0 mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  Говорит: {line.speakerLabel}
                </p>
                <p className="m-0 whitespace-pre-wrap leading-relaxed text-foreground">{line.body}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="m-0 text-muted-foreground">Здесь пока нет текста — добавьте replies или body в инспекторе.</p>
        )}
      </div>
      {advanceTarget ? (
        <div className="space-y-1">
          <Button type="button" className="w-full sm:w-auto" onClick={() => onLinearNext(advanceTarget.id)}>
            {advanceButtonLabel}
          </Button>
          {orderNxt && !linearNxt ? (
            <p className="m-0 text-[11px] leading-snug text-muted-foreground">
              Линейное продолжение по порядку узлов в сцене. В приложении здесь часто делают тап по экрану.
            </p>
          ) : null}
        </div>
      ) : null}
      {choices.length > 0 ? (
        <div className="space-y-2 border-t border-border pt-3">
          <p className="text-xs font-medium text-muted-foreground">Ваш ответ (реплика героя)</p>
          <div className="flex flex-col gap-2">
            {choices.map((t) => (
              <Button
                key={t.id}
                type="button"
                variant="secondary"
                className="h-auto min-h-11 justify-start whitespace-normal py-2.5 text-left text-sm"
                onClick={() => onPickTransition(t)}
              >
                {t.label?.trim() || t.editorLabel?.trim() || 'Выбор'}
              </Button>
            ))}
          </div>
        </div>
      ) : null}
      {!advanceTarget && choices.length === 0 ? (
        rawChoices.length > 0 ? (
          <p className="text-sm text-amber-800 dark:text-amber-200">
            Все варианты скрыты условиями при текущих навыках и флагах.
          </p>
        ) : (
          <p className="text-sm text-amber-800 dark:text-amber-200">
            Дальше нет следующей реплики в сцене и нет веток — проверьте порядок узлов или связи на графе.
          </p>
        )
      ) : null}
    </div>
  )
}
