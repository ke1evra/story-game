import { NextResponse } from 'next/server'

import { createGraphEdge } from '@/lib/server/graphMutations'
import { resolvePayloadAuthorization } from '@/lib/server/payloadWritable'

export async function POST(request: Request) {
  try {
    const auth = resolvePayloadAuthorization(request)
    const body = (await request.json()) as {
      sourceSceneId: string
      sourceDialogueNodeId?: string
      targetSceneId?: string
      targetDialogueNodeId?: string
      choiceLabel?: string
      transitionLabel?: string
    }
    if (!body.sourceSceneId) {
      return NextResponse.json({ message: 'sourceSceneId обязателен' }, { status: 400 })
    }
    const result = await createGraphEdge(auth, {
      sourceSceneId: body.sourceSceneId,
      sourceDialogueNodeId: body.sourceDialogueNodeId,
      targetSceneId: body.targetSceneId,
      targetDialogueNodeId: body.targetDialogueNodeId,
      choiceLabel: body.choiceLabel,
      transitionLabel: body.transitionLabel,
    })
    return NextResponse.json(result)
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    if (msg.includes('Нет авторизации')) {
      return NextResponse.json({ message: msg }, { status: 401 })
    }
    const isBadInput =
      msg.includes('Укажите ровно одну цель') ||
      msg.includes('Переход «сцена → та же сцена»') ||
      msg.includes('не принадлежит')
    return NextResponse.json({ message: msg }, { status: isBadInput ? 400 : 500 })
  }
}
