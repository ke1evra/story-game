/**
 * Только состояние интерфейса редактора. Не дублирует Payload-документы.
 * Доменный граф приходит отдельным snapshot (React Query / props).
 */
export type EditorMode = 'graph' | 'validation'

export type GraphNodeKind = 'scene'

/** Выбор на канвасе — id сущности Payload, не react-flow internal id при необходимости маппинга. */
export type SelectedGraphEntity =
  | { kind: 'scene'; id: string }
  | { kind: 'choice'; id: string }
  | null

export interface EditorUiState {
  mode: EditorMode
  selected: SelectedGraphEntity
}
