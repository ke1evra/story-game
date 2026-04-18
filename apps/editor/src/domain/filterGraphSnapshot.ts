import type { GraphSnapshot, SceneDraft } from '@/domain/graph-draft.types'

const emptyNarrativeSlice = (snapshot: GraphSnapshot): GraphSnapshot => ({
  ...snapshot,
  scenes: [],
  transitions: [],
  dialogueNodes: [],
  skillDefinitions: [],
  flagDefinitions: [],
  conditionGroups: [],
  conditions: [],
  effects: [],
})

function targetSceneIdForTransition(
  snapshot: GraphSnapshot,
  t: { targetSceneId?: string; targetDialogueNodeId?: string },
): string | undefined {
  if (t.targetSceneId) return t.targetSceneId
  if (t.targetDialogueNodeId) {
    const dn = snapshot.dialogueNodes.find((d) => d.id === t.targetDialogueNodeId)
    return dn?.sceneId
  }
  return undefined
}

/** Сцены текущей главы без служебных полей канваса. */
function chapterScenesClean(list: SceneDraft[]): SceneDraft[] {
  return list.map(({ canvasBridge: _b, ...rest }) => rest)
}

/** Симметричные мосты: исходящие (из главы наружу) и входящие (в главу извне). */
function annotateBridgeScenes(snapshot: GraphSnapshot, inChapter: SceneDraft[]): SceneDraft[] {
  const inChapterIds = new Set(inChapter.map((s) => s.id))

  const outgoingTargets = new Set<string>()
  for (const t of snapshot.transitions) {
    if (!inChapterIds.has(t.sourceSceneId)) continue
    const tgt = targetSceneIdForTransition(snapshot, t)
    if (tgt && !inChapterIds.has(tgt)) outgoingTargets.add(tgt)
  }

  const incomingSources = new Set<string>()
  for (const t of snapshot.transitions) {
    const tgt = targetSceneIdForTransition(snapshot, t)
    if (!tgt || !inChapterIds.has(tgt)) continue
    if (!inChapterIds.has(t.sourceSceneId)) incomingSources.add(t.sourceSceneId)
  }

  const bridgeIds = new Set<string>([...outgoingTargets, ...incomingSources])
  const byId = new Map(snapshot.scenes.map((s) => [s.id, s]))

  const bridges: SceneDraft[] = []
  for (const id of bridgeIds) {
    const raw = byId.get(id)
    if (!raw) continue
    const { canvasBridge: _drop, ...base } = raw
    const o = outgoingTargets.has(id)
    const i = incomingSources.has(id)
    const canvasBridge: SceneDraft['canvasBridge'] =
      o && i ? 'both' : o ? 'outgoing' : 'incoming'
    bridges.push({ ...base, canvasBridge })
  }

  return [...chapterScenesClean(inChapter), ...bridges]
}

/** Сцены обоих концов ребра есть в множестве (канвас). */
function transitionConnectsOnly(
  snapshot: GraphSnapshot,
  t: GraphSnapshot['transitions'][0],
  sceneIds: Set<string>,
): boolean {
  if (!sceneIds.has(t.sourceSceneId)) return false
  const tgt = targetSceneIdForTransition(snapshot, t)
  if (!tgt || !sceneIds.has(tgt)) return false
  return true
}

/** Сущности выбранной истории (предпросмотр, логика, инспектор — полный контекст истории). */
export function filterGraphSnapshot(snapshot: GraphSnapshot, storyId: string): GraphSnapshot {
  if (!storyId) return emptyNarrativeSlice(snapshot)

  const scenes = snapshot.scenes
    .filter((s) => s.storyId === storyId)
    .map(({ canvasBridge: _b, ...rest }) => rest)
  const sceneIds = new Set(scenes.map((s) => s.id))

  const transitions = snapshot.transitions.filter((t) => {
    if (!sceneIds.has(t.sourceSceneId)) return false
    if (t.targetSceneId && !sceneIds.has(t.targetSceneId)) return false
    if (t.targetDialogueNodeId) {
      const dn = snapshot.dialogueNodes.find((d) => d.id === t.targetDialogueNodeId)
      if (!dn || !sceneIds.has(dn.sceneId)) return false
    }
    return true
  })

  const dialogueNodes = snapshot.dialogueNodes.filter((d) => sceneIds.has(d.sceneId))

  const skillDefinitions = snapshot.skillDefinitions.filter((s) => s.storyId === storyId)
  const flagDefinitions = snapshot.flagDefinitions.filter((f) => f.storyId === storyId)
  const conditionGroups = snapshot.conditionGroups.filter((g) => g.storyId === storyId)
  const groupIds = new Set(conditionGroups.map((g) => g.id))
  const conditions = snapshot.conditions.filter((c) => groupIds.has(c.groupId))
  const effects = snapshot.effects.filter((e) => e.storyId === storyId)

  const characters = (snapshot.characters ?? []).filter(
    (c) => !c.storyId || c.storyId === storyId,
  )

  return {
    scenes,
    transitions,
    dialogueNodes,
    characters,
    skillDefinitions,
    flagDefinitions,
    conditionGroups,
    conditions,
    effects,
  }
}

/**
 * Канвас одной главы: сцены главы + мостовые сцены других глав (входящие и исходящие межглавные переходы).
 * У мостов выставляется `canvasBridge` для стиля на канвасе.
 */
export function filterGraphSnapshotByChapter(
  snapshot: GraphSnapshot,
  chapterId: string,
): GraphSnapshot {
  if (!chapterId) {
    return {
      ...snapshot,
      scenes: snapshot.scenes.map(({ canvasBridge: _b, ...rest }) => rest),
    }
  }

  const inChapter = snapshot.scenes.filter((s) => s.chapterId === chapterId)
  const inChapterIds = new Set(inChapter.map((s) => s.id))
  if (inChapterIds.size === 0) {
    return {
      ...snapshot,
      scenes: [],
      transitions: [],
      dialogueNodes: [],
    }
  }

  const scenes = annotateBridgeScenes(snapshot, inChapter)
  const sceneIds = new Set(scenes.map((s) => s.id))

  const transitions = snapshot.transitions.filter((t) =>
    transitionConnectsOnly(snapshot, t, sceneIds),
  )

  const dialogueNodes = snapshot.dialogueNodes.filter((d) => sceneIds.has(d.sceneId))

  return {
    ...snapshot,
    scenes,
    transitions,
    dialogueNodes,
  }
}
