import { NextResponse } from 'next/server'

import { payloadWritableFetch, resolvePayloadAuthorization } from '@/lib/server/payloadWritable'

export async function POST(request: Request) {
  try {
    const auth = resolvePayloadAuthorization(request)
    const body = await request.json()
    const res = await payloadWritableFetch(
      '/api/dialogue-nodes',
      {
        method: 'POST',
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
