import { headers } from 'next/headers'
import { NextResponse } from 'next/server'

import { getPayload } from 'payload'
import { extractJWT } from 'payload'

import config from '@payload-config'

/**
 * Возвращает JWT текущей сессии Payload (cookie), чтобы отдельный origin редактора
 * мог слать Authorization: JWT … на свой BFF. Вызывать только same-origin с credentials.
 */
export async function GET() {
  try {
    const payload = await getPayload({ config })
    const h = await headers()
    const token = extractJWT({ headers: h, payload })
    if (!token) {
      return NextResponse.json(
        { message: 'Нет активной сессии. Откройте /admin и войдите.' },
        { status: 401 },
      )
    }
    return NextResponse.json({ token })
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    return NextResponse.json({ message: msg }, { status: 500 })
  }
}
