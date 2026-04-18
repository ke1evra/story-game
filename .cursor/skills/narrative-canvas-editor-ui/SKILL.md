---
name: narrative-canvas-editor-ui
description: >-
  Designs UX for the narrative graph canvas editor: layout zones (canvas,
  property panel, navigation, preview, validation), editor modes, and visual
  states (empty, draft, published, invalid, unreachable, broken links). Use when
  planning or reviewing editor screens, flows for writers or game designers, or
  how to avoid cluttering the canvas with dialogue/choice nodes. Concrete
  canvas-vs-panel boundaries are in skill canvas-editor-boundaries. Answers must
  follow the five-part structure: screen composition, zones, user scenarios, UI
  states, component recommendations. Internal product bar (roles, publish,
  audit, playtest) — skill product-grade-internal-tool.
---

# Narrative canvas editor UI

## Instructions

1. Канвас ограничить **Scene** и **Ending**; детали сцены — только в боковой панели.
2. Развести режимы: правка графа, детали сцены, превью прохождения, панель валидации.
3. Состояния контента и графа отображать **на узлах, рёбрах и в списке валидации** согласованно (цвет/иконка/бейдж + легенда).
4. Каждый ответ — пять секций: состав экрана; зоны; сценарии; UI состояния; компоненты.
5. Не предлагать параллельную модель данных канваса; позиции узлов — поля Payload при сохранении.

## Связь с квестовым онбордингом

Пошаговый путь сценариста (история → глава → сцены → диалог → выборы → логика → валидация → предпросмотр) и чеклист готовности квеста — скил **`quest-editor-author-journey`**.
