import { payloadReadFetchUrl } from '@/lib/payloadUrl'

/** Ключ sessionStorage после редиректа с CMS (`/bridge-editor`). */
export const PAYLOAD_JWT_STORAGE_KEY = 'payload_jwt'

export function getStoredPayloadJwt(): string | null {
  if (typeof window === 'undefined') return null
  return sessionStorage.getItem(PAYLOAD_JWT_STORAGE_KEY)?.trim() || null
}

/** Добавляет `Authorization: JWT …` из sessionStorage, если заголовок ещё не задан. */
export function mergeEditorAuthHeaders(init?: HeadersInit): Headers {
  const h = new Headers(init)
  const t = getStoredPayloadJwt()
  if (t && !h.has('Authorization')) {
    h.set('Authorization', `JWT ${t}`)
  }
  return h
}

/** GET к Payload REST через `/api/editor/payload-read/*` (тот же origin, JWT из sessionStorage). */
export function payloadRead(restPathAndQuery: string, init?: RequestInit): Promise<Response> {
  const h = mergeEditorAuthHeaders(init?.headers)
  return fetch(payloadReadFetchUrl(restPathAndQuery), {
    ...init,
    headers: h,
    cache: init?.cache ?? 'no-store',
  })
}

export async function editorJson<T>(path: string, init?: RequestInit): Promise<T> {
  const h = mergeEditorAuthHeaders(init?.headers)
  if (init?.body != null && !h.has('Content-Type')) {
    h.set('Content-Type', 'application/json')
  }
  const r = await fetch(path, { ...init, headers: h })
  const text = await r.text()
  if (!r.ok) {
    let message = text || `${r.status} ${r.statusText}`
    try {
      const j = JSON.parse(text) as { message?: string; errors?: { message?: string }[] }
      if (j.errors?.[0]?.message) message = j.errors[0].message
      else if (j.message) message = j.message
    } catch {
      /* keep message */
    }
    const lower = message.toLowerCase()
    if (
      lower.includes('not allowed to perform') ||
      lower.includes('forbidden') ||
      r.status === 403
    ) {
      message = `${message} — возможно, истёк JWT: откройте в CMS /bridge-editor (предварительно /admin).`
    }
    throw new Error(message)
  }
  return text ? (JSON.parse(text) as T) : ({} as T)
}
