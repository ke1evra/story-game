import { NextResponse } from 'next/server'

import { payloadWritableJson, resolvePayloadAuthorization } from '@/lib/server/payloadWritable'

export async function POST(request: Request) {
  try {
    const auth = resolvePayloadAuthorization(request)
    const body = (await request.json()) as {
      chapterId: string
      title?: string
      slug?: string
      isChapterEntry?: boolean
      editorPosition?: { x: number; y: number }
    }
    if (!body.chapterId) {
      return NextResponse.json({ message: 'chapterId обязателен' }, { status: 400 })
    }
    const slug = body.slug?.trim() || `canvas-${Date.now().toString(36)}`
    const title = body.title?.trim() || 'Новая сцена'
    const created = await payloadWritableJson<{ id: string }>(
      '/api/scenes',
      {
        method: 'POST',
        body: JSON.stringify({
          chapter: body.chapterId,
          title,
          slug,
          isChapterEntry: Boolean(body.isChapterEntry),
          editorPosition: body.editorPosition ?? { x: 240, y: 160 },
          _status: 'published',
        }),
      },
      auth,
    )
    return NextResponse.json(created)
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    const status = msg.includes('Нет авторизации') ? 401 : 500
    return NextResponse.json({ message: msg }, { status })
  }
}
