import { type NextRequest, NextResponse } from 'next/server'

import { getPayloadServerBaseUrl } from '@/lib/server/payloadWritable'

/** Коллекции, доступные для публичного чтения через прокси редактора (GET). */
const ALLOWED = new Set([
  'stories',
  'chapters',
  'scenes',
  'choices',
  'dialogue-nodes',
  'characters',
  'condition-groups',
  'conditions',
  'effects',
  'flag-definitions',
  'skill-definitions',
  'transitions',
  'media',
])

function buildTargetPath(segments: string[], search: string): string | null {
  if (segments.length === 0) return null
  if (segments.some((s) => s.includes('..') || s.includes('\\'))) return null
  const col = segments[0]
  if (!ALLOWED.has(col)) return null
  return `/api/${segments.join('/')}${search}`
}

type Ctx = { params: { path?: string[] } }

export async function GET(req: NextRequest, { params }: Ctx) {
  const search = new URL(req.url).search
  const segments = params.path ?? []
  const target = buildTargetPath(segments, search)
  if (!target) {
    return NextResponse.json({ message: 'Недопустимый путь коллекции' }, { status: 403 })
  }

  const base = getPayloadServerBaseUrl()
  const headers = new Headers()
  headers.set('Accept', 'application/json')
  const auth = req.headers.get('authorization')
  if (auth) headers.set('Authorization', auth)
  const cookie = req.headers.get('cookie')
  if (cookie) headers.set('Cookie', cookie)

  try {
    const res = await fetch(`${base}${target}`, { headers, cache: 'no-store' })
    const body = await res.arrayBuffer()
    const ct = res.headers.get('content-type') ?? 'application/json'
    return new NextResponse(body, { status: res.status, headers: { 'Content-Type': ct } })
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    return NextResponse.json(
      { message: `Payload недоступен (${base}): ${msg}` },
      { status: 502 },
    )
  }
}
