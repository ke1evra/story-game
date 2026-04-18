'use client'

import { AlertCircle, AlertTriangle } from 'lucide-react'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'

/** Результат graph-validator; позже импорт из packages/graph-validator */
export type ValidationIssue = {
  level: 'error' | 'warn'
  code: string
  message: string
  entityId?: string
}

type ValidationPanelProps = {
  issues: ValidationIssue[]
  onFocusEntity: (entityId: string) => void
}

export function ValidationPanel({ issues, onFocusEntity }: ValidationPanelProps) {
  if (issues.length === 0) {
    return (
      <div className="p-6 text-sm text-muted-foreground">
        <p className="m-0">Нет замечаний.</p>
      </div>
    )
  }

  return (
    <ScrollArea className="h-full max-h-[calc(100vh-120px)]">
      <ul className="m-0 list-none space-y-3 p-4">
        {issues.map((issue) => (
          <li key={`${issue.code}-${issue.message}`}>
            <Alert variant={issue.level === 'error' ? 'destructive' : 'warning'} className="py-3">
              {issue.level === 'error' ? (
                <AlertCircle className="size-4" />
              ) : (
                <AlertTriangle className="size-4 text-amber-600" />
              )}
              <AlertTitle className="text-sm">{issue.code}</AlertTitle>
              <AlertDescription className="mt-1 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <span>{issue.message}</span>
                {issue.entityId ? (
                  <Button type="button" variant="outline" size="sm" onClick={() => onFocusEntity(issue.entityId!)}>
                    К узлу
                  </Button>
                ) : null}
              </AlertDescription>
            </Alert>
          </li>
        ))}
      </ul>
    </ScrollArea>
  )
}
