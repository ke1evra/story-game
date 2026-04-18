/**
 * Запросы к Payload из Route Handlers редактора.
 * Авторизация: заголовок от клиента `Authorization: JWT <token>` (мост из CMS)
 * или fallback `PAYLOAD_API_KEY` (users API-Key).
 */

export function getPayloadServerBaseUrl(): string {
  const raw =
    process.env.PAYLOAD_SERVER_URL?.trim() ||
    process.env.NEXT_PUBLIC_PAYLOAD_URL?.trim() ||
    'http://localhost:3000'
  return raw.replace(/\/$/, '')
}

/** Строка заголовка Authorization для fetch к Payload. */
export function resolvePayloadAuthorization(request: Request): string {
  const raw = (request.headers.get('authorization') ?? request.headers.get('Authorization') ?? '').trim()
  if (raw.startsWith('JWT ')) return raw
  if (raw.startsWith('Bearer ')) return `JWT ${raw.slice(7).trim()}`
  const key = process.env.PAYLOAD_API_KEY?.trim()
  if (key) return `users API-Key ${key}`
  throw new Error(
    'Нет авторизации: откройте редактор через CMS (/bridge-editor) или задайте PAYLOAD_API_KEY.',
  )
}

/**
 * Проверка срока JWT без обращения к Payload (iss/exp в payload).
 * Возвращает true, если токен похож на JWT и уже истёк (или невалиден как JWT).
 */
export function isJwtExpiredOrInvalid(authorizationJwtHeader: string, skewSeconds = 60): boolean {
  const raw = authorizationJwtHeader.trim()
  if (!raw.startsWith('JWT ')) return false
  const token = raw.slice(4).trim()
  const parts = token.split('.')
  if (parts.length < 2) return true
  try {
    const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4))
    const json = JSON.parse(Buffer.from(b64 + pad, 'base64').toString('utf8')) as { exp?: number }
    if (typeof json.exp !== 'number') return false
    return json.exp < Math.floor(Date.now() / 1000) + skewSeconds
  } catch {
    return true
  }
}

export async function payloadWritableFetch(
  path: string,
  init: RequestInit | undefined,
  authorization: string,
): Promise<Response> {
  const base = getPayloadServerBaseUrl()
  const url = path.startsWith('http') ? path : `${base}${path.startsWith('/') ? path : `/${path}`}`
  const headers = new Headers(init?.headers)
  headers.set('Authorization', authorization)
  if (init?.body != null && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  return fetch(url, { ...init, headers })
}

export async function payloadWritableJson<T>(
  path: string,
  init: RequestInit | undefined,
  authorization: string,
): Promise<T> {
  const res = await payloadWritableFetch(path, init, authorization)
  const text = await res.text()
  if (!res.ok) {
    throw new Error(text || `${res.status} ${res.statusText}`)
  }
  return text ? (JSON.parse(text) as T) : ({} as T)
}
