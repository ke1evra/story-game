import type {
  DialogueNodeDraft,
  GraphSnapshot,
  SceneDraft,
  TransitionDraft,
} from '@/domain/graph-draft.types'

export type PreviewStep =
  /** Нужно явно выбрать точку входа (несколько вариантов). */
  | { kind: 'pick_entry'; scenes: SceneDraft[]; prompt: string }
  /** На сцене есть только «верхнеуровневые» выборы (без узла диалога) — игрок должен нажать. */
  | { kind: 'hub'; sceneId: string }
  | { kind: 'dialogue'; sceneId: string; nodeId: string }
  /** Сцена с флажком «финал» — показываем эпилог. */
  | { kind: 'finale'; sceneId: string }
  /** Некуда идти — подсказка автору. */
  | { kind: 'blocked'; message: string }

export function sceneById(snapshot: GraphSnapshot, id: string) {
  return snapshot.scenes.find((s) => s.id === id)
}

export function dialogueNodeById(snapshot: GraphSnapshot, id: string) {
  return snapshot.dialogueNodes.find((d) => d.id === id)
}

/** Имя персонажа по id для подписи в предпросмотре. */
export function characterDisplayName(snapshot: GraphSnapshot, speakerId: string | undefined): string {
  if (!speakerId) return 'Без спикера'
  const hit = snapshot.characters?.find((c) => c.id === speakerId)
  return hit?.name?.trim() || `id:${speakerId.slice(-6)}`
}

/** Строки реплики с указанием говорящего (для UI предпросмотра). */
export function dialogueNodeLines(
  dn: DialogueNodeDraft,
  snapshot: GraphSnapshot,
): { speakerLabel: string; body: string }[] {
  if (dn.replies && dn.replies.length > 0) {
    return dn.replies
      .slice()
      .sort((a, b) => a.order - b.order)
      .map((r) => ({
        speakerLabel: characterDisplayName(snapshot, r.speakerId),
        body: r.body.trim(),
      }))
      .filter((x) => x.body.length > 0)
  }
  const body = (dn.body ?? '').trim()
  if (!body) return []
  return [{ speakerLabel: characterDisplayName(snapshot, dn.speakerId), body }]
}

/** Текст узла для предпросмотра: replies или legacy body (плоская строка). */
export function dialogueNodeDisplayText(dn: DialogueNodeDraft): string {
  if (dn.replies && dn.replies.length > 0) {
    return dn.replies
      .slice()
      .sort((a, b) => a.order - b.order)
      .map((r) => r.body.trim())
      .filter(Boolean)
      .join('\n\n')
  }
  return (dn.body ?? '').trim()
}

export function orphanTransitionsForScene(snapshot: GraphSnapshot, sceneId: string): TransitionDraft[] {
  return snapshot.transitions.filter((t) => t.sourceSceneId === sceneId && !t.sourceDialogueNodeId)
}

export function choicesFromDialogueNode(
  snapshot: GraphSnapshot,
  sceneId: string,
  dialogueNodeId: string,
): TransitionDraft[] {
  return snapshot.transitions.filter(
    (t) => t.sourceSceneId === sceneId && t.sourceDialogueNodeId === dialogueNodeId,
  )
}

export function firstDialogueNodeInScene(snapshot: GraphSnapshot, sceneId: string): DialogueNodeDraft | undefined {
  const list = snapshot.dialogueNodes.filter((d) => d.sceneId === sceneId)
  if (list.length === 0) return undefined
  return list.slice().sort((a, b) => a.order - b.order || a.id.localeCompare(b.id))[0]
}

function sortScenesByTitle(scenes: SceneDraft[]) {
  return scenes.slice().sort((a, b) => a.title.localeCompare(b.title, 'ru'))
}

/**
 * Вход в сцену: если на уровне сцены есть выборы — показываем их; иначе сразу первая реплика.
 * Без лишнего шага «начать диалог».
 */
export function enterSceneStep(snapshot: GraphSnapshot, sceneId: string): PreviewStep {
  const scene = sceneById(snapshot, sceneId)
  const title = scene?.title ?? 'сцена'

  if (scene?.isEnding) {
    return { kind: 'finale', sceneId }
  }

  const orphans = orphanTransitionsForScene(snapshot, sceneId)
  if (orphans.length > 0) {
    return { kind: 'hub', sceneId }
  }

  const first = firstDialogueNodeInScene(snapshot, sceneId)
  if (first) {
    return { kind: 'dialogue', sceneId, nodeId: first.id }
  }

  return {
    kind: 'blocked',
    message: `В сцене «${title}» нет реплик и нет кнопок выбора на уровне сцены. Добавьте узлы диалога или выбор, ведущий с нижней точки сцены.`,
  }
}

/**
 * Первый шаг предпросмотра: один вход — сразу в игру; несколько — один экран выбора понятными кнопками.
 */
export function initialPreviewStep(snapshot: GraphSnapshot): PreviewStep {
  if (snapshot.scenes.length === 0) {
    return { kind: 'blocked', message: 'В этой истории пока нет сцен.' }
  }

  const entries = sortScenesByTitle(snapshot.scenes.filter((s) => s.isChapterEntry))

  if (entries.length === 1) {
    return enterSceneStep(snapshot, entries[0].id)
  }

  if (entries.length > 1) {
    return {
      kind: 'pick_entry',
      scenes: entries,
      prompt: 'С чего начнётся глава? Выберите входную сцену (отмечена как вход в главу).',
    }
  }

  const all = sortScenesByTitle(snapshot.scenes)
  if (all.length === 1) {
    return enterSceneStep(snapshot, all[0].id)
  }

  return {
    kind: 'pick_entry',
    scenes: all,
    prompt:
      'Отметьте в CMS у стартовых сцен флажок «вход в главу» — тогда предпросмотр откроется сразу с нужного места. Пока выберите сцену для старта вручную:',
  }
}

/** Сырой переход из графа → следующий шаг (с автозаходом в сцену). */
export function stepAfterTransition(snapshot: GraphSnapshot, t: TransitionDraft): PreviewStep | null {
  if (t.targetDialogueNodeId) {
    const dn = dialogueNodeById(snapshot, t.targetDialogueNodeId)
    if (!dn) return null
    return { kind: 'dialogue', sceneId: dn.sceneId, nodeId: dn.id }
  }
  if (t.targetSceneId) {
    return enterSceneStep(snapshot, t.targetSceneId)
  }
  return null
}

export function linearNextNode(
  snapshot: GraphSnapshot,
  sceneId: string,
  nodeId: string,
): DialogueNodeDraft | undefined {
  const dn = dialogueNodeById(snapshot, nodeId)
  if (!dn?.nextLinearNodeId) return undefined
  const nxt = dialogueNodeById(snapshot, dn.nextLinearNodeId)
  if (!nxt || nxt.sceneId !== sceneId) return undefined
  return nxt
}

/**
 * Следующий узел в той же сцене по порядку `order` (и id), если дальше в цепочке есть ещё узлы.
 * Используется в предпросмотре, когда нет nextLinearNode и нет исходящих выборов — аналог «тапа» в приложении.
 */
export function implicitNextDialogueNodeByOrder(
  snapshot: GraphSnapshot,
  sceneId: string,
  currentNodeId: string,
): DialogueNodeDraft | undefined {
  const current = dialogueNodeById(snapshot, currentNodeId)
  if (!current || current.sceneId !== sceneId) return undefined

  const chain = snapshot.dialogueNodes
    .filter((d) => d.sceneId === sceneId)
    .slice()
    .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id))

  const i = chain.findIndex((d) => d.id === currentNodeId)
  if (i < 0 || i >= chain.length - 1) return undefined
  return chain[i + 1]
}
