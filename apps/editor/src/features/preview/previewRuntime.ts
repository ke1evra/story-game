import type {
  ConditionDraft,
  EffectDraft,
  GraphSnapshot,
  TransitionDraft,
} from '@/domain/graph-draft.types'
import {
  dialogueNodeById,
  initialPreviewStep,
  sceneById,
  type PreviewStep,
} from '@/features/preview/storyPreviewEngine'

export type PreviewRuntimeState = {
  skills: Record<string, number>
  flags: Record<string, boolean>
  relationships: Record<string, number>
}

export type PreviewFrame = {
  step: PreviewStep
  runtime: PreviewRuntimeState
}

function jsonToBool(v: unknown): boolean {
  if (v === true || v === 'true') return true
  if (v === false || v === 'false') return false
  if (typeof v === 'number') return v !== 0
  return Boolean(v)
}

function cloneRuntime(s: PreviewRuntimeState): PreviewRuntimeState {
  return {
    skills: { ...s.skills },
    flags: { ...s.flags },
    relationships: { ...s.relationships },
  }
}

export function createInitialPreviewRuntime(snapshot: GraphSnapshot): PreviewRuntimeState {
  const skills: Record<string, number> = {}
  for (const def of snapshot.skillDefinitions) {
    skills[def.id] = 0
  }
  const flags: Record<string, boolean> = {}
  for (const def of snapshot.flagDefinitions) {
    flags[def.id] = false
  }
  return { skills, flags, relationships: {} }
}

function maxSkillLevel(snapshot: GraphSnapshot, skillDefId: string): number {
  const def = snapshot.skillDefinitions.find((s) => s.id === skillDefId)
  return def?.maxLevel ?? 100
}

export function applyEffect(
  snapshot: GraphSnapshot,
  state: PreviewRuntimeState,
  effect: EffectDraft,
): PreviewRuntimeState {
  const next = cloneRuntime(state)
  if (effect.kind === 'set_flag' && effect.flagDefinitionId != null) {
    next.flags[effect.flagDefinitionId] = Boolean(effect.flagValue)
  } else if (effect.kind === 'delta_skill' && effect.skillDefinitionId != null) {
    const delta = effect.skillDelta ?? 0
    const cap = maxSkillLevel(snapshot, effect.skillDefinitionId)
    const cur = next.skills[effect.skillDefinitionId] ?? 0
    next.skills[effect.skillDefinitionId] = Math.min(cap, Math.max(0, cur + delta))
  } else if (effect.kind === 'set_relationship' && effect.characterId != null) {
    next.relationships[effect.characterId] = effect.relationshipValue ?? 0
  }
  return next
}

export function applySceneOnEnterEffects(
  snapshot: GraphSnapshot,
  state: PreviewRuntimeState,
  sceneId: string,
): PreviewRuntimeState {
  const scene = sceneById(snapshot, sceneId)
  const ids = scene?.onEnterEffectIds
  if (!ids?.length) return state
  let next = state
  for (const eid of ids) {
    const effect = snapshot.effects.find((e) => e.id === eid)
    if (effect) next = applyEffect(snapshot, next, effect)
  }
  return next
}

function evalCondition(
  snapshot: GraphSnapshot,
  state: PreviewRuntimeState,
  c: ConditionDraft,
): boolean {
  const op = c.operator
  if (c.kind === 'flag' && c.flagDefinitionId) {
    const cur = state.flags[c.flagDefinitionId] === true
    const want = jsonToBool(c.value)
    if (op === 'eq') return cur === want
    if (op === 'neq') return cur !== want
    return false
  }
  if (c.kind === 'skill' && c.skillDefinitionId) {
    const cur = state.skills[c.skillDefinitionId] ?? 0
    const target = Number(c.value)
    if (!Number.isFinite(target)) return false
    switch (op) {
      case 'eq':
        return cur === target
      case 'neq':
        return cur !== target
      case 'gte':
        return cur >= target
      case 'lte':
        return cur <= target
      case 'gt':
        return cur > target
      case 'lt':
        return cur < target
      default:
        return false
    }
  }
  if (c.kind === 'relationship' && c.characterId) {
    const cur = state.relationships[c.characterId] ?? 0
    const target = Number(c.value)
    if (!Number.isFinite(target)) return false
    switch (op) {
      case 'eq':
        return cur === target
      case 'neq':
        return cur !== target
      case 'gte':
        return cur >= target
      case 'lte':
        return cur <= target
      case 'gt':
        return cur > target
      case 'lt':
        return cur < target
      default:
        return false
    }
  }
  return false
}

export function evaluateConditionGroup(
  snapshot: GraphSnapshot,
  state: PreviewRuntimeState,
  groupId: string,
): boolean {
  const group = snapshot.conditionGroups.find((g) => g.id === groupId)
  if (!group) return true
  const list = snapshot.conditions.filter((c) => c.groupId === groupId)
  if (list.length === 0) return true
  if (group.mode === 'any') {
    return list.some((c) => evalCondition(snapshot, state, c))
  }
  return list.every((c) => evalCondition(snapshot, state, c))
}

export function canEnterScene(
  snapshot: GraphSnapshot,
  state: PreviewRuntimeState,
  sceneId: string,
): boolean {
  const scene = sceneById(snapshot, sceneId)
  if (!scene?.entryConditionGroupId) return true
  return evaluateConditionGroup(snapshot, state, scene.entryConditionGroupId)
}

export function filterTransitionsForPreview(
  snapshot: GraphSnapshot,
  state: PreviewRuntimeState,
  transitions: TransitionDraft[],
): TransitionDraft[] {
  return transitions.filter((t) => {
    if (!t.conditionGroupId) return true
    return evaluateConditionGroup(snapshot, state, t.conditionGroupId)
  })
}

export function computeRuntimeAfterTransition(
  snapshot: GraphSnapshot,
  currentSceneId: string | undefined,
  t: {
    targetSceneId?: string
    targetDialogueNodeId?: string
  },
  runtime: PreviewRuntimeState,
): PreviewRuntimeState {
  if (t.targetSceneId) {
    return applySceneOnEnterEffects(snapshot, runtime, t.targetSceneId)
  }
  if (t.targetDialogueNodeId) {
    const dn = dialogueNodeById(snapshot, t.targetDialogueNodeId)
    if (!dn) return runtime
    if (dn.sceneId !== currentSceneId) {
      return applySceneOnEnterEffects(snapshot, runtime, dn.sceneId)
    }
  }
  return runtime
}

export function initialPreviewFrame(snapshot: GraphSnapshot): PreviewFrame {
  const base = createInitialPreviewRuntime(snapshot)
  const step = initialPreviewStep(snapshot)
  if (step.kind === 'dialogue' || step.kind === 'hub' || step.kind === 'finale') {
    return {
      step,
      runtime: applySceneOnEnterEffects(snapshot, base, step.sceneId),
    }
  }
  return { step, runtime: base }
}
