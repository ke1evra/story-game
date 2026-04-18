import { NextResponse } from 'next/server'

import { deleteSceneCascade } from '@/lib/server/graphMutations'
import {
  payloadWritableFetch,
  payloadWritableJson,
  resolvePayloadAuthorization,
} from '@/lib/server/payloadWritable'

type Ctx = { params: { id: string } }

export async function PATCH(request: Request, { params }: Ctx) {
  try {
    const auth = resolvePayloadAuthorization(request)
    const body = await request.json()
    const res = await payloadWritableFetch(
      `/api/scenes/${encodeURIComponent(params.id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(body),
      },
      auth,
    )
    const text = await res.text()
    if (!res.ok) {
      return NextResponse.json({ message: text || res.statusText }, { status: res.status })
    }
    return NextResponse.json(text ? JSON.parse(text) : {})
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    const status = msg.includes('Нет авторизации') ? 401 : 500
    return NextResponse.json({ message: msg }, { status })
  }
}

export async function DELETE(request: Request, { params }: Ctx) {
  try {
    const auth = resolvePayloadAuthorization(request)
    await deleteSceneCascade(params.id, auth)
    return NextResponse.json({ ok: true })
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    const status = msg.includes('Нет авторизации') ? 401 : 500
    return NextResponse.json({ message: msg }, { status })
  }
}

export async function GET(request: Request, { params }: Ctx) {
  try {
    const auth = resolvePayloadAuthorization(request)
    const doc = await payloadWritableJson<unknown>(
      `/api/scenes/${encodeURIComponent(params.id)}?depth=2`,
      undefined,
      auth,
    )
    return NextResponse.json(doc)
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    const status = msg.includes('Нет авторизации') ? 401 : 500
    return NextResponse.json({ message: msg }, { status })
  }
}
