/**
 * Подмена `@payloadcms/next/dist/utilities/meta`: в dev `metadataBase` берётся из Host запроса,
 * иначе при PAYLOAD_PUBLIC_SERVER_URL=http://localhost редиректит на localhost с другого ПК в LAN.
 * Импорт идёт относительным путём к пакету, чтобы не сработал webpack-alias на этот модуль.
 */
import { headers } from 'next/headers'

import { generateMetadata as payloadGenerateMetadata } from '../../node_modules/@payloadcms/next/dist/utilities/meta.js'

export async function generateMetadata(
  args: Parameters<typeof payloadGenerateMetadata>[0],
): Promise<Awaited<ReturnType<typeof payloadGenerateMetadata>>> {
  const result = await payloadGenerateMetadata(args)
  if (process.env.NODE_ENV === 'production') {
    return result
  }
  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host')
  const proto = h.get('x-forwarded-proto') ?? 'http'
  if (!host) {
    return result
  }
  try {
    return {
      ...result,
      metadataBase: new URL(`${proto}://${host}`),
    }
  } catch {
    return result
  }
}
