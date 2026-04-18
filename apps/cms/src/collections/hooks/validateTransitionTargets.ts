import type { CollectionBeforeChangeHook } from 'payload'

/**
 * Ровно одна цель: Scene XOR DialogueNode.
 * Финал квеста — сцена с isEnding, не отдельная сущность.
 */
export const validateTransitionTargets: CollectionBeforeChangeHook = ({
  data,
}) => {
  const scene = data?.targetScene
  const dialogue = data?.targetDialogueNode
  const hasScene =
    scene !== undefined && scene !== null && `${scene}`.length > 0
  const hasDialogue =
    dialogue !== undefined && dialogue !== null && `${dialogue}`.length > 0

  const n = [hasScene, hasDialogue].filter(Boolean).length
  if (n !== 1) {
    throw new Error(
      'Transition: укажите ровно одну цель — targetScene или targetDialogueNode.',
    )
  }

  return data
}
