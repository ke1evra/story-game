import Link from 'next/link'
import React from 'react'

const editorUrl = process.env.NEXT_PUBLIC_EDITOR_URL ?? 'http://localhost:3001'

export default function HomePage() {
  return (
    <div>
      <h1>Narrative platform</h1>
      <p>
        <Link href="/admin">Админка Payload</Link> — контент и сценарии.
      </p>
      <p>
        <Link href="/bridge-editor">Canvas editor (с авторизацией из CMS)</Link> — переносит JWT сессии
        Payload в редактор.
      </p>
      <p style={{ fontSize: 14 }}>
        Прямая ссылка без моста:{' '}
        <a href={editorUrl}>{editorUrl}</a> (нужен API-ключ в .env редактора или предварительный мост).
      </p>
      <p style={{ color: '#666', fontSize: 14 }}>
        Нужны MongoDB и переменные из <code>apps/cms/.env</code> (см. <code>.env.example</code> в корне
        репозитория).
      </p>
    </div>
  )
}
