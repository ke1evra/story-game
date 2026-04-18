import type { CollectionBeforeChangeHook } from 'payload'

/**
 * Либо непустой legacy `body`, либо хотя бы одна реплика с текстом.
 */
export const validateDialogueNodeContent: CollectionBeforeChangeHook = ({ data }) => {
  const body = data?.body
  const hasBody = typeof body === 'string' && body.trim().length > 0
  const replies = (data?.replies as { body?: unknown }[] | undefined) ?? []
  const hasReplies = replies.some((r) => typeof r?.body === 'string' && r.body.trim().length > 0)
  if (!hasBody && !hasReplies) {
    throw new Error('Укажите текст в поле «body» или добавьте хотя бы одну реплику в «replies».')
  }
  return data
}
