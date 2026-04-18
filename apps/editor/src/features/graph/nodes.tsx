'use client'

import { Handle, Position, type NodeProps } from 'reactflow'

import { Card, CardContent } from '@/components/ui/card'
import type { DialogueChoiceVm, DialogueNodeFlowVm } from '@/features/graph/mapSnapshotToFlow'
import { cn } from '@/lib/utils'

const handleDot = {
  width: 12,
  height: 12,
  border: '2px solid white',
  boxSizing: 'border-box' as const,
  boxShadow: '0 0 0 1px rgba(15,23,42,0.14)',
}

const choiceHandleStyle = {
  ...handleDot,
  background: '#0ea5e9',
  right: 5,
  top: '50%',
  transform: 'translateY(-50%)',
  zIndex: 2,
} as const

type SceneData = {
  label: string
  status: string
  /** Сцена-финал (эпилог в инспекторе / предпросмотре). */
  isEnding?: boolean
  /** Межглавный мост при фильтре канваса по главе. */
  canvasBridge?: 'outgoing' | 'incoming' | 'both'
  selected?: boolean
  /** Подсветка мини-карточки при выборе соответствующего ребра (choice). */
  highlightChoiceId?: string
  dialogueFlow?: DialogueNodeFlowVm[]
  orphanChoices?: DialogueChoiceVm[]
}

function choiceTargetLine(ch: DialogueChoiceVm): string {
  const kind = ch.targetKind === 'dialogue' ? 'узел' : 'сцена'
  return `${kind}: ${ch.targetTitle}`
}

export function SceneFlowNode({ data, isConnectable }: NodeProps<SceneData>) {
  const isSel = data.selected
  const flow = data.dialogueFlow ?? []
  const orphans = data.orphanChoices ?? []
  const hl = data.highlightChoiceId
  const finale = Boolean(data.isEnding)
  const bridge = data.canvasBridge

  return (
    <Card
      className={cn(
        'min-w-[248px] max-w-[320px] overflow-visible border-2 py-0 shadow-md transition-shadow',
        bridge === 'outgoing' &&
          !isSel &&
          'border-dashed border-amber-500/85 bg-amber-50/55 dark:border-amber-400/70 dark:bg-amber-950/35',
        bridge === 'incoming' &&
          !isSel &&
          'border-dashed border-cyan-600/80 bg-cyan-50/50 dark:border-cyan-400/65 dark:bg-cyan-950/35',
        bridge === 'both' &&
          !isSel &&
          'border-dashed border-amber-500/75 bg-gradient-to-br from-amber-50/50 via-background to-cyan-50/50 ring-2 ring-cyan-500/35 dark:from-amber-950/30 dark:to-cyan-950/30 dark:border-amber-400/60 dark:ring-cyan-400/30',
        finale &&
          !isSel &&
          !bridge &&
          'border-violet-200 bg-violet-50/80 dark:border-violet-800 dark:bg-violet-950/35',
        finale && !isSel && bridge && 'bg-violet-50/40 dark:bg-violet-950/25',
        isSel ? 'border-primary ring-2 ring-primary/20' : !finale && !bridge && 'border-border',
      )}
    >
      <CardContent className="relative overflow-visible px-3 pb-10 pt-3">
        <Handle
          type="target"
          position={Position.Top}
          id="in"
          isConnectable={isConnectable}
          style={{ ...handleDot, background: '#64748b', top: -6 }}
        />
        <div className="break-words text-sm font-semibold leading-snug">{data.label}</div>
        {bridge ? (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {bridge === 'outgoing' ? (
              <span className="inline-flex rounded-md border border-amber-600/40 bg-amber-100/90 px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-amber-950 dark:border-amber-500/50 dark:bg-amber-950/60 dark:text-amber-100">
                Мост → другая глава
              </span>
            ) : null}
            {bridge === 'incoming' ? (
              <span className="inline-flex rounded-md border border-cyan-600/40 bg-cyan-100/90 px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-cyan-950 dark:border-cyan-500/50 dark:bg-cyan-950/60 dark:text-cyan-50">
                Мост ← из другой главы
              </span>
            ) : null}
            {bridge === 'both' ? (
              <>
                <span className="inline-flex rounded-md border border-amber-600/40 bg-amber-100/90 px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-amber-950 dark:border-amber-500/50 dark:bg-amber-950/60 dark:text-amber-100">
                  → наружу
                </span>
                <span className="inline-flex rounded-md border border-cyan-600/40 bg-cyan-100/90 px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-cyan-950 dark:border-cyan-500/50 dark:bg-cyan-950/60 dark:text-cyan-50">
                  ← внутрь
                </span>
              </>
            ) : null}
          </div>
        ) : null}
        <div
          className={cn(
            'text-xs leading-normal text-muted-foreground',
            bridge ? 'mt-1' : 'mt-1.5',
          )}
        >
          {finale ? (
            <span className="font-medium text-violet-800 dark:text-violet-200">финал · </span>
          ) : null}
          сцена · {data.status}
        </div>
        <div className="mt-3 border-t border-border/80 pt-3">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            Диалог внутри сцены
          </div>
          {flow.length > 0 ? (
            <ul className="mt-2 list-none space-y-3 p-0">
              {flow.map((dn) => (
                <li
                  key={dn.id}
                  className={cn(
                    'relative rounded-lg border border-border/60 bg-background/90 py-2 pl-4 pr-4 text-[11px] leading-relaxed',
                    dn.graphAnchor && 'border-primary/45 bg-primary/[0.06]',
                  )}
                >
                  <Handle
                    type="target"
                    position={Position.Left}
                    id={`dn-in-${dn.id}`}
                    isConnectable={isConnectable}
                    style={{
                      ...handleDot,
                      background: '#64748b',
                      left: 6,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      zIndex: 2,
                    }}
                  />
                  <div className="flex gap-2">
                    <span className="w-6 shrink-0 pt-px font-mono text-[10px] text-muted-foreground">
                      {dn.order}
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="break-words">
                        <span
                          className={cn(
                            'font-medium text-foreground',
                            !dn.graphAnchor && 'text-muted-foreground',
                          )}
                        >
                          {dn.title?.trim() || '—'}
                        </span>
                        {dn.graphAnchor ? (
                          <span className="ml-1.5 inline-block rounded bg-muted px-1.5 py-px text-[9px] font-medium">
                            ветки графа
                          </span>
                        ) : null}
                        {dn.replyLineCount && dn.replyLineCount > 0 ? (
                          <span className="ml-1.5 inline-block rounded bg-sky-500/15 px-1.5 py-px text-[9px] font-medium text-sky-900 dark:text-sky-100">
                            {dn.replyLineCount} репл.
                          </span>
                        ) : null}
                      </div>
                      {dn.linearNext ? (
                        <div
                          className={cn(
                            'break-words border-l-2 border-emerald-500/70 pl-2.5 text-[10px] leading-snug text-emerald-800 dark:text-emerald-200',
                            dn.linearNext.broken && 'border-amber-500 text-amber-800 dark:text-amber-200',
                          )}
                        >
                          {dn.linearNext.broken ? (
                            <>→ далее: узел не в этой сцене (проверьте nextLinearNode)</>
                          ) : (
                            <>
                              → далее без выбора: <span className="font-mono">#{dn.linearNext.order}</span>{' '}
                              {dn.linearNext.title?.trim() || '—'}
                            </>
                          )}
                        </div>
                      ) : null}
                      <div className="space-y-2 pt-0.5">
                        {dn.choices.map((ch) => {
                          const isHl = hl === ch.choiceId
                          return (
                            <div
                              key={ch.choiceId}
                              className={cn(
                                'relative rounded-md border border-sky-500/25 bg-sky-500/[0.07] px-2.5 py-2 pr-6 shadow-sm dark:border-sky-400/20 dark:bg-sky-950/25',
                                isHl && 'border-primary ring-2 ring-primary/30 dark:ring-primary/40',
                              )}
                            >
                              <Handle
                                type="source"
                                position={Position.Right}
                                id={`ch-out-${ch.choiceId}`}
                                isConnectable
                                isConnectableStart={false}
                                style={choiceHandleStyle}
                              />
                              <div className="break-words text-[10px] font-medium leading-snug text-muted-foreground">
                                «{ch.label}»
                              </div>
                              <div className="mt-1 break-words text-[11px] font-semibold leading-snug text-sky-950 dark:text-sky-100">
                                → {choiceTargetLine(ch)}
                              </div>
                            </div>
                          )
                        })}
                        {isConnectable ? (
                          <div className="relative rounded-md border border-dashed border-muted-foreground/35 bg-muted/20 px-2.5 py-2 pr-6">
                            <Handle
                              type="source"
                              position={Position.Right}
                              id={`dn-out-${dn.id}`}
                              isConnectable={isConnectable}
                              style={{
                                ...handleDot,
                                background: '#2563eb',
                                right: 5,
                                top: '50%',
                                transform: 'translateY(-50%)',
                                zIndex: 2,
                              }}
                            />
                            <div className="text-[10px] font-medium leading-snug text-muted-foreground">
                              Новый переход…
                            </div>
                            <div className="mt-0.5 text-[9px] leading-tight text-muted-foreground/90">
                              Потяните к другой сцене или к узлу диалога
                            </div>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mb-0 mt-2 text-[11px] italic leading-relaxed text-muted-foreground">
              Нет узлов диалога
            </p>
          )}
          {orphans.length > 0 ? (
            <div className="mt-4 max-h-48 overflow-y-auto border-t border-dashed border-amber-500/40 pt-3">
              <div className="text-[10px] font-semibold text-amber-800 dark:text-amber-200">
                Выборы без привязки к узлу
              </div>
              <div className="mt-2 space-y-2">
                {orphans.map((ch) => {
                  const isHl = hl === ch.choiceId
                  return (
                    <div
                      key={ch.choiceId}
                      className={cn(
                        'relative rounded-md border border-amber-500/35 bg-amber-500/[0.08] px-2.5 py-2 pr-6 shadow-sm dark:bg-amber-950/20',
                        isHl && 'border-primary ring-2 ring-primary/30',
                      )}
                    >
                      <Handle
                        type="source"
                        position={Position.Right}
                        id={`ch-out-${ch.choiceId}`}
                        isConnectable
                        isConnectableStart={false}
                        style={{
                          ...handleDot,
                          background: '#d97706',
                          right: 5,
                          top: '50%',
                          transform: 'translateY(-50%)',
                          zIndex: 2,
                        }}
                      />
                      <div className="break-words text-[10px] font-medium leading-snug text-amber-900/90 dark:text-amber-100/90">
                        «{ch.label}»
                      </div>
                      <div className="mt-1 break-words text-[11px] font-semibold leading-snug text-amber-950 dark:text-amber-50">
                        → {choiceTargetLine(ch)}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ) : null}
        </div>
        <Handle
          type="source"
          position={Position.Bottom}
          id="out"
          isConnectable={isConnectable}
          style={{ ...handleDot, background: '#2563eb', bottom: -6 }}
        />
      </CardContent>
    </Card>
  )
}
