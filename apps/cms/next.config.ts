import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

/** npm workspaces поднимают clsx в корень; Webpack ищет пакет от apps/cms — один явный путь без postinstall. */
function resolveClsxForWebpack(): string {
  const local = path.join(dirname, 'node_modules/clsx')
  if (fs.existsSync(local)) return local
  return path.join(dirname, '../../node_modules/clsx')
}

const nextConfig: NextConfig = {
  /** Доступ к dev (HMR и т.д.) с других устройств в LAN по IP хоста. */
  allowedDevOrigins: [
    '192.168.1.17',
    'http://192.168.1.17',
    'http://192.168.1.17:3000',
  ],
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'raw.githubusercontent.com', pathname: '/**' },
    ],
    localPatterns: [{ pathname: '/api/media/file/**' }],
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }
    webpackConfig.resolve.alias = {
      ...webpackConfig.resolve.alias,
      clsx: resolveClsxForWebpack(),
      '@payloadcms/next/dist/utilities/meta.js': path.join(dirname, 'src/lib/payload-metadata-dev.ts'),
    }
    return webpackConfig
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
