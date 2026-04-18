import React from 'react'

import './styles.css'

export const metadata = {
  description: 'Narrative platform — Payload CMS',
  title: 'Narrative platform',
}

export default function FrontendLayout(props: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>
        <main>{props.children}</main>
      </body>
    </html>
  )
}
