import { NextResponse } from 'next/server'

import { isJwtExpiredOrInvalid, resolvePayloadAuthorization } from '@/lib/server/payloadWritable'

export async function GET(request: Request) {
  try {
    const auth = resolvePayloadAuthorization(request)
    if (auth.startsWith('JWT ') && isJwtExpiredOrInvalid(auth)) {
      return NextResponse.json({
        writable: false,
        hint: 'Сессия Payload истекла. Зайдите в /admin и снова откройте /bridge-editor (или обновите токен).',
      })
    }
    return NextResponse.json({
      writable: true,
      hint: null as string | null,
    })
  } catch {
    return NextResponse.json({
      writable: false,
      hint: 'Откройте редактор через CMS (/bridge-editor) или задайте PAYLOAD_API_KEY в apps/editor/.env.local.',
    })
  }
}
