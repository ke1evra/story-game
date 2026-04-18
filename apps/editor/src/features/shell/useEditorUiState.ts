import { useCallback, useState } from 'react'

import type { EditorMode, EditorUiState, SelectedGraphEntity } from '@/domain/editor-ui.types'

const initial: EditorUiState = {
  mode: 'graph',
  selected: null,
}

export function useEditorUiState() {
  const [state, setState] = useState<EditorUiState>(initial)

  const setMode = useCallback((mode: EditorMode) => {
    setState((s) => ({ ...s, mode }))
  }, [])

  const setSelected = useCallback((selected: SelectedGraphEntity) => {
    setState((s) => ({ ...s, selected }))
  }, [])

  return { ...state, setMode, setSelected }
}
