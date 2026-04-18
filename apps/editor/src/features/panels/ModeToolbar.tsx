'use client'

import type { EditorMode } from '@/domain/editor-ui.types'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

const modes: { id: EditorMode; label: string }[] = [
  { id: 'graph', label: 'Граф' },
  { id: 'validation', label: 'Проверка' },
]

type ModeToolbarProps = {
  mode: EditorMode
  onModeChange: (mode: EditorMode) => void
  className?: string
}

export function ModeToolbar({ mode, onModeChange, className }: ModeToolbarProps) {
  return (
    <Tabs
      value={mode}
      onValueChange={(v: string) => onModeChange(v as EditorMode)}
      className={cn('w-full sm:w-auto', className)}
    >
      <TabsList
        role="tablist"
        aria-label="Режим редактора"
        className="h-9 gap-0.5 rounded-lg bg-muted/70 p-0.5"
      >
        {modes.map((m) => (
          <TabsTrigger key={m.id} value={m.id} className="px-3 py-1.5 text-xs sm:text-sm">
            {m.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}
