'use client'

import { useEffect, useState } from 'react'

const editorUrl = process.env.NEXT_PUBLIC_EDITOR_URL ?? 'http://localhost:3001'

export default function BridgeEditorPage() {
  const [msg, setMsg] = useState('Проверка сессии Payload…')

  useEffect(() => {
    void (async () => {
      try {
        const r = await fetch('/api/editor-bridge', { credentials: 'include' })
        if (r.status === 401) {
          setMsg('Нужна авторизация. Переход в админку…')
          window.location.href = '/admin/login'
          return
        }
        if (!r.ok) {
          setMsg(await r.text())
          return
        }
        const { token } = (await r.json()) as { token: string }
        const safe = encodeURIComponent(token)
        window.location.replace(`${editorUrl}/#payload_jwt=${safe}`)
      } catch (e) {
        setMsg(e instanceof Error ? e.message : String(e))
      }
    })()
  }, [])

  return (
    <div style={{ padding: 24, fontFamily: 'system-ui' }}>
      <p>{msg}</p>
    </div>
  )
}
