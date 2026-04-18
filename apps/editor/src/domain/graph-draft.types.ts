/**
 * Черновой snapshot для канваса до появления общего пакета `packages/types`.
 * Свести с полями Payload (scenes, transitions).
 */
export interface SceneDraft {
  id: string
  title: string
  editorPosition: { x: number; y: number }
  /** Из chapter.story (depth) — для фильтра графа по истории */
  storyId?: string
  /** id документа Chapter (поле scene.chapter). */
  chapterId?: string
  /** Стартовые сцены главы — для предпросмотра «с чего начать». */
  isChapterEntry?: boolean
  /** Финал ветки: эпилог и завершение в предпросмотре/runtime. */
  isEnding?: boolean
  /** Текст финала (если isEnding). */
  epilogue?: string
  /** Условие входа в сцену (предпросмотр / runtime). */
  entryConditionGroupId?: string
  /** Эффекты при входе в сцену (порядок как в CMS). */
  onEnterEffectIds?: string[]
  _status?: 'draft' | 'published'
  /**
   * Только канвас при фильтре по главе: сцена из другой главы, показанная как межглавный мост.
   * Не приходит из Payload — выставляет `filterGraphSnapshotByChapter`.
   */
  canvasBridge?: 'outgoing' | 'incoming' | 'both'
}

export interface TransitionDraft {
  /** id ребра = id документа Choice в Payload */
  id: string
  choiceId: string
  transitionId: string
  sourceSceneId: string
  /** Узел диалога, к которому привязан выбор (инспектор / превью на сцене). */
  sourceDialogueNodeId?: string
  targetSceneId?: string
  /** Переход к узлу диалога (сцена берётся из узла; часто остаёмся в текущей сцене). */
  targetDialogueNodeId?: string
  /** Текст на кнопке выбора */
  label?: string
  /** Подпись transition (рёбра в редакторе) */
  editorLabel?: string
  /** Выбор виден только при выполнении группы условий. */
  conditionGroupId?: string
}

export interface SkillDefinitionDraft {
  id: string
  storyId?: string
  key: string
  label: string
  maxLevel: number
}

export interface FlagDefinitionDraft {
  id: string
  storyId?: string
  key: string
  label: string
}

export interface ConditionGroupDraft {
  id: string
  storyId?: string
  mode: 'all' | 'any'
}

export interface ConditionDraft {
  id: string
  groupId: string
  kind: 'flag' | 'skill' | 'relationship'
  flagDefinitionId?: string
  skillDefinitionId?: string
  characterId?: string
  operator: string
  value: unknown
}

export interface EffectDraft {
  id: string
  storyId?: string
  kind: 'set_flag' | 'delta_skill' | 'set_relationship'
  flagDefinitionId?: string
  flagValue?: boolean
  skillDefinitionId?: string
  skillDelta?: number
  characterId?: string
  relationshipValue?: number
}

/** Реплика внутри узла диалога (Payload `replies[]`). */
export interface DialogueReplyDraft {
  order: number
  body: string
  lineId?: string
  speakerId?: string
}

/** Персонаж для подписей в предпросмотре (id + имя; storyId — для фильтра по истории). */
export interface CharacterNameRef {
  id: string
  name: string
  storyId?: string
}

/** Узел диалога на сцене — для превью на карточке сцены (канвас). */
export interface DialogueNodeDraft {
  id: string
  sceneId: string
  order: number
  title?: string
  graphAnchor?: boolean
  /** Следующий узел без выбора игрока (линейное продолжение внутри сцены). */
  nextLinearNodeId?: string
  /** Подпись кнопки линейного «далее» (в т. ч. когда отвечает ГГ без вариантов). Пусто — «Далее». */
  linearContinueLabel?: string
  /** Говорящий для единственного блока `body` (без массива replies). */
  speakerId?: string
  /** Несколько реплик подряд; если пусто — используется legacy `body` на документе. */
  replies?: DialogueReplyDraft[]
  /** Legacy текст узла, если нет replies. */
  body?: string
}

export interface GraphSnapshot {
  scenes: SceneDraft[]
  transitions: TransitionDraft[]
  dialogueNodes: DialogueNodeDraft[]
  /** Имена персонажей для подписей реплик в предпросмотре/рантайме. */
  characters?: CharacterNameRef[]
  skillDefinitions: SkillDefinitionDraft[]
  flagDefinitions: FlagDefinitionDraft[]
  conditionGroups: ConditionGroupDraft[]
  conditions: ConditionDraft[]
  effects: EffectDraft[]
}
