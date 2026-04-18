import { editorJson } from '@/lib/editorClient'

/** Прокси к Payload: путь вида `dialogue-nodes` или `dialogue-nodes/:id` + query в строке. */
export function editorPayloadUrl(pathAndQuery: string): string {
  const t = pathAndQuery.replace(/^\//, '')
  return `/api/editor/payload/${t}`
}

export async function editorPayloadJson<T>(pathAndQuery: string, init?: RequestInit): Promise<T> {
  return editorJson<T>(editorPayloadUrl(pathAndQuery), init)
}
