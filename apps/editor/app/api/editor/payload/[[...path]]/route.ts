import { type NextRequest, NextResponse } from 'next/server'

import { payloadWritableFetch, resolvePayloadAuthorization } from '@/lib/server/payloadWritable'

/** Разрешённые коллекции Payload для записи/чтения через редактор (не users, не migrations). */
const ALLOWED = new Set([
  'stories',
  'chapters',
  'scenes',
  'dialogue-nodes',
  'choices',
  'transitions',
  'characters',
  'condition-groups',
  'conditions',
  'effects',
  'flag-definitions',
  'skill-definitions',
  'media',
])

function buildTargetPath(segments: string[], search: string): string | null {
  if (segments.length === 0) return null
  if (segments.some((s) => s.includes('..') || s.includes('\\'))) return null
  const col = segments[0]
  if (!ALLOWED.has(col)) return null
  const tail = segments.slice(1).join('/')
  return `/api/${col}${tail ? `/${tail}` : ''}${search}`
}

async function forward(req: NextRequest, method: string, segments: string[]) {
  try {
    const auth = resolvePayloadAuthorization(req)
    const search = new URL(req.url).search
    const target = buildTargetPath(segments, search)
    if (!target) {
      return NextResponse.json({ message: 'Недопустимый путь коллекции' }, { status: 403 })
    }

    const init: RequestInit = { method }

    if (method !== 'GET' && method !== 'HEAD') {
      const ct = req.headers.get('content-type')
      if (ct?.includes('multipart/form-data')) {
        init.body = await req.arrayBuffer()
        init.headers = { 'Content-Type': ct }
      } else {
        const text = await req.text()
        init.body = text || undefined
        if (text) {
          init.headers = { 'Content-Type': ct ?? 'application/json' }
        }
      }
    }

    const res = await payloadWritableFetch(target, init, auth)
    const body = await res.arrayBuffer()
    const outCt = res.headers.get('content-type') ?? 'application/json'
    return new NextResponse(body, { status: res.status, headers: { 'Content-Type': outCt } })
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    const status = msg.includes('Нет авторизации') ? 401 : 500
    return NextResponse.json({ message: msg }, { status })
  }
}

type Ctx = { params: { path?: string[] } }

export async function GET(req: NextRequest, { params }: Ctx) {
  return forward(req, 'GET', params.path ?? [])
}

export async function POST(req: NextRequest, { params }: Ctx) {
  return forward(req, 'POST', params.path ?? [])
}

export async function PATCH(req: NextRequest, { params }: Ctx) {
  return forward(req, 'PATCH', params.path ?? [])
}

export async function DELETE(req: NextRequest, { params }: Ctx) {
  return forward(req, 'DELETE', params.path ?? [])
}
