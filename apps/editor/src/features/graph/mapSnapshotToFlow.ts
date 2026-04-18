import type { Edge, Node } from 'reactflow'

import type { SelectedGraphEntity } from '@/domain/editor-ui.types'
import type { GraphSnapshot, TransitionDraft } from '@/domain/graph-draft.types'

/** Выбор игрока на узле → цель на графе сцен / узла диалога. */
export type DialogueChoiceVm = {
  /** id документа Choice в Payload (= id ребра на канвасе); ручка исхода: ch-out-{choiceId}. */
  choiceId: string
  label: string
  targetTitle: string
  targetKind: 'scene' | 'dialogue'
}

/** Узел диалога с линейным «далее» и исходящими выборами (ребра канваса). */
export type DialogueNodeFlowVm = {
  id: string
  order: number
  title?: string
  graphAnchor?: boolean
  /** Сколько строк в replies[] (если 0 — в Payload может быть только legacy body). */
  replyLineCount?: number
  /** nextLinearNode: следующая реплика без кнопки выбора. */
  linearNext?: { order: number; title?: string; broken?: boolean }
  choices: DialogueChoiceVm[]
}

function sceneTitle(snapshot: GraphSnapshot, sceneId: string): string {
  return snapshot.scenes.find((x) => x.id === sceneId)?.title ?? 'сцена'
}

function sceneFinaleSuffix(snapshot: GraphSnapshot, sceneId: string): string {
  const s = snapshot.scenes.find((x) => x.id === sceneId)
  return s?.isEnding ? ' (финал)' : ''
}

function transitionToChoiceVm(snapshot: GraphSnapshot, t: TransitionDraft): DialogueChoiceVm {
  const label = (t.label ?? t.editorLabel ?? 'выбор').trim() || 'выбор'
  const choiceId = t.id
  if (t.targetDialogueNodeId) {
    const dn = snapshot.dialogueNodes.find((d) => d.id === t.targetDialogueNodeId)
    const title = dn ? `#${dn.order} ${(dn.title ?? '').trim()}`.trim() : 'битая ссылка'
    return {
      choiceId,
      label,
      targetTitle: title || `#${(t.targetDialogueNodeId ?? '').slice(-6)}`,
      targetKind: 'dialogue',
    }
  }
  const sid = t.targetSceneId ?? ''
  return {
    choiceId,
    label,
    targetTitle: `${sceneTitle(snapshot, sid)}${sceneFinaleSuffix(snapshot, sid)}`,
    targetKind: 'scene',
  }
}

/** Собирает превью потока диалога внутри сцены для карточки на канвасе. */
export function buildDialogueFlowForScene(sceneId: string, snapshot: GraphSnapshot): DialogueNodeFlowVm[] {
  const dnodes = snapshot.dialogueNodes
    .filter((d) => d.sceneId === sceneId)
    .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id))
  const byId = new Map(dnodes.map((d) => [d.id, d]))

  const choicesByDn = new Map<string, TransitionDraft[]>()
  for (const t of snapshot.transitions) {
    if (t.sourceSceneId !== sceneId) continue
    const dnid = t.sourceDialogueNodeId
    if (!dnid) continue
    const arr = choicesByDn.get(dnid) ?? []
    arr.push(t)
    choicesByDn.set(dnid, arr)
  }

  return dnodes.map((dn) => {
    let linearNext: DialogueNodeFlowVm['linearNext']
    if (dn.nextLinearNodeId) {
      const nxt = byId.get(dn.nextLinearNodeId)
      if (nxt) {
        linearNext = { order: nxt.order, title: nxt.title }
      } else {
        linearNext = { order: 0, title: undefined, broken: true }
      }
    }

    const choices = (choicesByDn.get(dn.id) ?? []).map((t) => transitionToChoiceVm(snapshot, t))

    return {
      id: dn.id,
      order: dn.order,
      title: dn.title,
      graphAnchor: dn.graphAnchor,
      replyLineCount: dn.replies?.length ?? 0,
      linearNext,
      choices,
    }
  })
}

export function buildOrphanChoicesForScene(sceneId: string, snapshot: GraphSnapshot): DialogueChoiceVm[] {
  return snapshot.transitions
    .filter((t) => t.sourceSceneId === sceneId && !t.sourceDialogueNodeId)
    .map((t) => transitionToChoiceVm(snapshot, t))
}

/** Доменный snapshot → React Flow; подсветка выбранного узла или ребра (choice). */
export function mapSnapshotToFlow(
  snapshot: GraphSnapshot,
  selected: SelectedGraphEntity,
): { nodes: Node[]; edges: Edge[] } {
  const nodes: Node[] = snapshot.scenes.map((s) => {
    const dialogueFlow = buildDialogueFlowForScene(s.id, snapshot)
    const orphanChoices = buildOrphanChoicesForScene(s.id, snapshot)
    return {
      id: s.id,
      type: 'scene',
      position: s.editorPosition,
      data: {
        label: s.title,
        status: s._status ?? 'draft',
        isEnding: Boolean(s.isEnding),
        canvasBridge: s.canvasBridge,
        selected: selected?.kind === 'scene' && selected.id === s.id,
        highlightChoiceId:
          selected?.kind === 'choice' &&
          snapshot.transitions.some((t) => t.id === selected.id && t.sourceSceneId === s.id)
            ? selected.id
            : undefined,
        dialogueFlow,
        orphanChoices,
      },
    }
  })

  const edges: Edge[] = snapshot.transitions.map((t) => {
    const edgeSelected = selected?.kind === 'choice' && selected.id === t.id
    /** Ребро всегда крепится к мини-карточке выбора (или сироты на сцене). Новые связи — с `out` или `dn-out-*`. */
    const sourceHandle = `ch-out-${t.id}`

    let target: string
    let targetHandle: string
    if (t.targetSceneId) {
      target = t.targetSceneId
      targetHandle = 'in'
    } else if (t.targetDialogueNodeId) {
      const dn = snapshot.dialogueNodes.find((d) => d.id === t.targetDialogueNodeId)
      target = dn?.sceneId ?? t.sourceSceneId
      targetHandle = `dn-in-${t.targetDialogueNodeId}`
    } else {
      target = ''
      targetHandle = 'in'
    }

    return {
      id: t.id,
      source: t.sourceSceneId,
      target,
      sourceHandle,
      targetHandle,
      type: 'smoothstep',
      pathOptions: { borderRadius: 14 },
      label: t.label ?? t.editorLabel ?? '',
      style: edgeSelected
        ? { stroke: '#2563eb', strokeWidth: 2.75 }
        : { stroke: '#64748b', strokeWidth: 2 },
      labelStyle: { fontSize: 11, fill: '#475569', fontWeight: 500 },
      labelBgStyle: { fill: '#f8fafc', stroke: '#e2e8f0', strokeWidth: 1 },
      labelBgPadding: [4, 6] as [number, number],
      labelBgBorderRadius: 6,
    }
  })

  return { nodes, edges }
}

/** Подсветка выбора узла / выбранного ребра (choice); позиции не трогаем. */
export function applyNodeSelectionHighlight(
  nodes: Node[],
  selected: SelectedGraphEntity,
  snapshot: GraphSnapshot,
): Node[] {
  return nodes.map((n) => {
    if (n.type === 'scene') {
      const highlightChoiceId =
        selected?.kind === 'choice' &&
        snapshot.transitions.some((t) => t.id === selected.id && t.sourceSceneId === n.id)
          ? selected.id
          : undefined
      return {
        ...n,
        data: {
          ...n.data,
          selected: selected?.kind === 'scene' && selected.id === n.id,
          highlightChoiceId,
        },
      }
    }
    return n
  })
}

/** Подсветка выбранного ребра. */
export function applyEdgeSelectionHighlight(edges: Edge[], selected: SelectedGraphEntity): Edge[] {
  return edges.map((e) => {
    const edgeSelected = selected?.kind === 'choice' && selected.id === e.id
    return {
      ...e,
      style: edgeSelected
        ? { stroke: '#2563eb', strokeWidth: 2.75 }
        : { stroke: '#64748b', strokeWidth: 2 },
    }
  })
}
