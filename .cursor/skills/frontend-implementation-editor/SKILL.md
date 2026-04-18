---
name: frontend-implementation-editor
description: >-
  Implements production-ready Next.js/React/TypeScript for the narrative graph
  editor: React Flow canvas, property panels, forms, and validation UI with
  explicit types and minimal global state. Use when writing or refactoring editor
  code, file layout, hooks, Payload client usage, or separating UI state from
  domain data. Domain graph must stay aligned with Payload (see skill
  payload-first-core). Canvas node scope vs property panel — skill
  canvas-editor-boundaries. Layering domain vs persistence vs runtime vs editor
  UI state — skill editor-separation-of-concerns. Responses must include file
  structure, components, hooks/services, types, and code.
---

# Frontend implementation (narrative editor)

## Instructions

1. Предлагай **структуру `apps/editor`** с разделением `app/`, `src/features/`, `src/domain/` (типы UI), `src/lib/` (API).
2. Канвас: только **Scene** и **Ending** как ноды; рёбра из **Transition**; сохранение `editorPosition` через явный API-вызов.
3. Панель свойств: формы по выбранной сущности; не дублировать весь граф в форме.
4. Валидация: список из `graph-validator`, клик → `setSelectedNodeId` + fit view.
5. Каждый ответ по задаче фронта — **пять блоков**: структура файлов; компоненты; hooks/services; типы; код.
