import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { ru } from '@payloadcms/translations/languages/ru'
import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { buildConfig } from 'payload'
import sharp from 'sharp'

import { collections } from './collections/index'
import { globals } from './globals/index'
import { Users } from './collections/Users'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const isProd = process.env.NODE_ENV === 'production'

/**
 * В development `serverURL` пустой + `csrf: []` → сессия с любым Origin.
 * Абсолютные URL для metadata/Open Graph подставляет `src/lib/payload-metadata-dev.ts` из Host запроса
 * (иначе @payloadcms/next берёт PAYLOAD_PUBLIC_SERVER_URL / localhost → редирект с другого ПК в LAN).
 */
const serverURL = isProd
  ? (process.env.PAYLOAD_PUBLIC_SERVER_URL ?? 'http://localhost:3000')
  : ''

const corsExtra = (process.env.PAYLOAD_CORS_ORIGINS?.split(',') ?? [])
  .map((s) => s.trim())
  .filter(Boolean)

export default buildConfig({
  serverURL,
  csrf: isProd ? [serverURL, 'http://localhost:3000', 'http://127.0.0.1:3000'] : [],
  cors: isProd ? [serverURL, 'http://localhost:3001', ...corsExtra].filter(Boolean) : '*',
  /**
   * Одна локаль админки: одинаковые строки на SSR и при гидратации (иначе ru vs en из Accept-Language / кэша).
   * Нужна EN — замени импорт на `@payloadcms/translations/languages/en`, fallbackLanguage: `en`.
   */
  i18n: {
    fallbackLanguage: 'ru',
    supportedLanguages: {
      ru,
    },
  },
  sharp,
  secret: process.env.PAYLOAD_SECRET ?? 'CHANGE_ME_DEV_ONLY',
  db: mongooseAdapter({
    url: process.env.DATABASE_URI ?? 'mongodb://127.0.0.1:27017/narrative-platform',
  }),
  admin: {
    user: Users.slug,
    /**
     * Браузер (Chrome Remote Desktop, расширения) может добавлять атрибуты на `<html>`
     * только на клиенте — без этого React выдаёт hydration mismatch, особенно при просмотре по локалке.
     */
    suppressHydrationWarning: true,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections,
  globals,
  editor: lexicalEditor(),
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
})
