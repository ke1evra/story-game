export function getPayloadBaseUrl(): string {
  if (typeof window !== 'undefined') {
    return process.env.NEXT_PUBLIC_PAYLOAD_URL ?? 'http://localhost:3000'
  }
  return process.env.NEXT_PUBLIC_PAYLOAD_URL ?? 'http://localhost:3000'
}

/**
 * Same-origin прокси редактора → Payload REST (избегает CORS и «Failed to fetch» при editor :3001 / cms :3000).
 * `restPathAndQuery` — путь как после `/api/` в CMS: `stories?limit=10`, `scenes/abc?depth=2`.
 */
export function payloadReadFetchUrl(restPathAndQuery: string): string {
  const q = restPathAndQuery.indexOf('?')
  const pathOnly = q === -1 ? restPathAndQuery : restPathAndQuery.slice(0, q)
  const query = q === -1 ? '' : restPathAndQuery.slice(q)
  const trimmed = pathOnly.replace(/^\/+/, '')
  if (!trimmed) {
    throw new Error('payloadReadFetchUrl: укажите путь, например stories?limit=10')
  }
  return `/api/editor/payload-read/${trimmed}${query}`
}
