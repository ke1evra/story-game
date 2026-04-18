import type {
  ConditionDraft,
  DialogueReplyDraft,
  EffectDraft,
  GraphSnapshot,
} from '@/domain/graph-draft.types'

function relId(val: unknown): string | undefined {
  if (val == null) return undefined
  if (typeof val === 'string' || typeof val === 'number') return String(val)
  if (typeof val === 'object' && val !== null && 'id' in val) {
    return String((val as { id: string | number }).id)
  }
  return undefined
}

type DocsResponse<T> = { docs: T[] }

function parseEditorPosition(
  raw: unknown,
  fallback: { x: number; y: number },
): { x: number; y: number } {
  if (
    raw &&
    typeof raw === 'object' &&
    raw !== null &&
    'x' in raw &&
    'y' in raw
  ) {
    const o = raw as Record<string, unknown>
    return { x: Number(o.x), y: Number(o.y) }
  }
  return fallback
}

function storyIdFromChapterField(chapter: unknown): string | undefined {
  if (!chapter || typeof chapter !== 'object' || chapter === null) return undefined
  const story = (chapter as { story?: unknown }).story
  return relId(story)
}

function parseOnEnterEffectIds(raw: unknown): string[] | undefined {
  if (!Array.isArray(raw) || raw.length === 0) return undefined
  const ids: string[] = []
  for (const item of raw) {
    const id = relId(item)
    if (id) ids.push(id)
  }
  return ids.length > 0 ? ids : undefined
}

export type LogicPayloadBundle = {
  skillDefinitions?: DocsResponse<Record<string, unknown>>
  flagDefinitions?: DocsResponse<Record<string, unknown>>
  conditionGroups?: DocsResponse<Record<string, unknown>>
  conditions?: DocsResponse<Record<string, unknown>>
  effects?: DocsResponse<Record<string, unknown>>
}

/** Собирает снимок графа из публичных REST-ответов Payload (depth на choices; сцены с chapter→story). */
export function mapPayloadToGraphSnapshot(
  scenesRes: DocsResponse<Record<string, unknown>>,
  choicesRes: DocsResponse<Record<string, unknown>>,
  dialogueNodesRes: DocsResponse<Record<string, unknown>>,
  logic?: LogicPayloadBundle,
): GraphSnapshot {
  const scenes = scenesRes.docs.map((doc) => ({
    id: String(doc.id),
    title: typeof doc.title === 'string' ? doc.title : String(doc.id),
    editorPosition: parseEditorPosition(doc.editorPosition, { x: 0, y: 0 }),
    storyId: storyIdFromChapterField(doc.chapter),
    chapterId: relId(doc.chapter),
    isChapterEntry: Boolean(doc.isChapterEntry),
    isEnding: Boolean(doc.isEnding),
    epilogue: typeof doc.epilogue === 'string' ? doc.epilogue : undefined,
    entryConditionGroupId: relId(doc.entryConditionGroup),
    onEnterEffectIds: parseOnEnterEffectIds(doc.onEnterEffects),
    _status: doc._status === 'published' ? ('published' as const) : ('draft' as const),
  }))

  const transitions: GraphSnapshot['transitions'] = []

  for (const ch of choicesRes.docs) {
    const dialogueNode = ch.dialogueNode as Record<string, unknown> | string | undefined
    const transition = ch.transition as Record<string, unknown> | string | undefined
    if (!transition || typeof transition === 'string') continue

    const dn = typeof dialogueNode === 'object' && dialogueNode !== null ? dialogueNode : undefined
    const sceneRef = dn?.scene
    const sourceSceneId = relId(sceneRef)
    if (!sourceSceneId) continue

    let sourceDialogueNodeId: string | undefined
    if (typeof dialogueNode === 'string' && dialogueNode.trim()) {
      sourceDialogueNodeId = dialogueNode.trim()
    } else if (dn && 'id' in dn && (dn as { id: unknown }).id != null) {
      sourceDialogueNodeId = String((dn as { id: unknown }).id)
    }

    const targetSceneId = relId(transition.targetScene)
    const targetDialogueNodeId = relId(transition.targetDialogueNode)
    const label = typeof ch.label === 'string' ? ch.label : undefined
    const transitionId = relId(transition)
    if (!transitionId) continue
    const editorLabel =
      typeof transition.editorLabel === 'string' ? transition.editorLabel : undefined
    const choiceId = String(ch.id)
    const conditionGroupId = relId(ch.conditionGroup)

    transitions.push({
      id: choiceId,
      choiceId,
      transitionId,
      sourceSceneId,
      sourceDialogueNodeId,
      targetSceneId,
      targetDialogueNodeId,
      label,
      editorLabel,
      conditionGroupId,
    })
  }

  const dialogueNodes: GraphSnapshot['dialogueNodes'] = dialogueNodesRes.docs
    .map((doc) => {
      const sceneId = relId(doc.scene)
      if (!sceneId) return null
      const nextLin = relId(doc.nextLinearNode)
      const rawReplies = doc.replies
      let replies: DialogueReplyDraft[] | undefined
      if (Array.isArray(rawReplies) && rawReplies.length > 0) {
        replies = rawReplies
          .map((r, idx) => {
            if (!r || typeof r !== 'object') return null
            const o = r as Record<string, unknown>
            const body = typeof o.body === 'string' ? o.body : ''
            return {
              order: Number(o.order) || idx,
              body,
              lineId: typeof o.lineId === 'string' ? o.lineId : undefined,
              speakerId: relId(o.speaker),
            }
          })
          .filter((x): x is NonNullable<typeof x> => x != null && x.body.trim().length > 0)
      }
      const legacyBody = typeof doc.body === 'string' ? doc.body.trim() : ''
      const nodeSpeaker = relId(doc.speaker)
      const linearLbl =
        typeof doc.linearContinueLabel === 'string' ? doc.linearContinueLabel.trim() : ''
      return {
        id: String(doc.id),
        sceneId,
        order: Number(doc.order) || 0,
        title: typeof doc.title === 'string' ? doc.title : undefined,
        graphAnchor: Boolean(doc.graphAnchor),
        nextLinearNodeId: nextLin || undefined,
        linearContinueLabel: linearLbl.length > 0 ? linearLbl : undefined,
        speakerId: nodeSpeaker || undefined,
        replies: replies && replies.length > 0 ? replies : undefined,
        body: legacyBody.length > 0 ? legacyBody : undefined,
      }
    })
    .filter((x): x is NonNullable<typeof x> => x != null)
    .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id))

  const emptyLogic = {
    skillDefinitions: [] as GraphSnapshot['skillDefinitions'],
    flagDefinitions: [] as GraphSnapshot['flagDefinitions'],
    conditionGroups: [] as GraphSnapshot['conditionGroups'],
    conditions: [] as ConditionDraft[],
    effects: [] as EffectDraft[],
  }

  if (!logic) {
    return { scenes, transitions, dialogueNodes, ...emptyLogic }
  }

  const skillDefinitions = (logic.skillDefinitions?.docs ?? []).map((doc) => ({
    id: String(doc.id),
    storyId: relId(doc.story),
    key: typeof doc.key === 'string' ? doc.key : String(doc.id),
    label: typeof doc.label === 'string' ? doc.label : String(doc.id),
    maxLevel: typeof doc.maxLevel === 'number' && Number.isFinite(doc.maxLevel) ? doc.maxLevel : 100,
  }))

  const flagDefinitions = (logic.flagDefinitions?.docs ?? []).map((doc) => ({
    id: String(doc.id),
    storyId: relId(doc.story),
    key: typeof doc.key === 'string' ? doc.key : String(doc.id),
    label: typeof doc.label === 'string' ? doc.label : String(doc.id),
  }))

  const conditionGroups = (logic.conditionGroups?.docs ?? []).map((doc) => ({
    id: String(doc.id),
    storyId: relId(doc.story),
    mode: doc.mode === 'any' ? ('any' as const) : ('all' as const),
  }))

  const conditions: ConditionDraft[] = (logic.conditions?.docs ?? [])
    .map((doc) => {
      const groupId = relId(doc.group)
      if (!groupId) return null
      const kind: ConditionDraft['kind'] =
        doc.kind === 'skill'
          ? 'skill'
          : doc.kind === 'relationship'
            ? 'relationship'
            : 'flag'
      return {
        id: String(doc.id),
        groupId,
        kind,
        flagDefinitionId: relId(doc.flagDefinition),
        skillDefinitionId: relId(doc.skillDefinition),
        characterId: relId(doc.character),
        operator: typeof doc.operator === 'string' ? doc.operator : 'eq',
        value: doc.value,
      }
    })
    .filter((x): x is NonNullable<typeof x> => x != null)

  const effects: EffectDraft[] = (logic.effects?.docs ?? [])
    .map((doc) => {
      const kindRaw = doc.kind
      const kind =
        kindRaw === 'delta_skill'
          ? ('delta_skill' as const)
          : kindRaw === 'set_relationship'
            ? ('set_relationship' as const)
            : ('set_flag' as const)
      return {
        id: String(doc.id),
        storyId: relId(doc.story),
        kind,
        flagDefinitionId: relId(doc.flagDefinition),
        flagValue: typeof doc.flagValue === 'boolean' ? doc.flagValue : undefined,
        skillDefinitionId: relId(doc.skillDefinition),
        skillDelta: typeof doc.skillDelta === 'number' ? doc.skillDelta : undefined,
        characterId: relId(doc.character),
        relationshipValue:
          typeof doc.relationshipValue === 'number' ? doc.relationshipValue : undefined,
      }
    })
    .filter((e) => e.id.length > 0)

  return {
    scenes,
    transitions,
    dialogueNodes,
    skillDefinitions,
    flagDefinitions,
    conditionGroups,
    conditions,
    effects,
  }
}
