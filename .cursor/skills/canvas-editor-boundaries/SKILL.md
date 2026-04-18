---
name: canvas-editor-boundaries
description: >-
  Defines what belongs on the narrative graph canvas vs the property panel.
  Canvas shows only large nodes (Scene, Ending; optional Branch nodes later).
  Conditions, effects, and dialogue lines are edited in the side panel for the
  selected node, not as canvas nodes. Keeps the graph readable. Use when
  designing or implementing the editor layout, React Flow node types, or when
  tempted to put every narrative entity on the canvas.
---

# Canvas editor boundaries

## Purpose

Canvas editor **визуализирует и правит narrative graph** на уровне **крупных узлов** и **переходов между ними**. Цель — **читаемый** граф для сценариста и геймдизайнера, а не полная карта каждой строки текста и каждого условия.

## На canvas (узлы)

- **Scene** — обязательно.
- **Ending** — обязательно как терминальный узел.
- **Branch nodes** (или аналог крупного визуального якоря ветки) — **только при необходимости**, в Phase 2+; не вводить без явного продуктового запроса.

Рёбра: агрегированные **Transition** (подписи можно брать из выборов или `editorLabel`).

## Не на canvas

Не выводить отдельными нодами (и не раздувать граф ими):

- **Condition** / **ConditionGroup**
- **Effect**
- **DialogueNode** и отдельные **строки диалога**
- **Choice** как сотни мелких узлов (выборы редактируются в панели при выбранной сцене / цепочке диалога)

Вся эта детализация — в **боковой панели (property panel)** выбранного **Scene** или **Ending** (вкладки/секции: диалог, выборы, условия входа, эффекты при входе и т.д.).

## Читаемость

- Ограничивай количество визуальных элементов на экране; группируй по главам (фильтр, слои, minimap).
- Индикация проблем (invalid, unreachable) — **бейджи/обводка на крупных узлах** + список в validation mode, а не новые типы нод для каждой ошибки.

## Связь с данными

Данные по-прежнему в **Payload**; канвас отображает и редактирует **поля документов** (включая layout), не параллельную модель (см. скил `payload-first-core`). Разделение **логика сюжета / позиции / UI state** — скил **`editor-separation-of-concerns`**.

## Anti-patterns

- Рендерить каждый `DialogueNode` как узел React Flow в большой истории.
- Дублировать редактирование условий и на канвасе, и в панели без нужды.
- Использовать canvas как единственный способ добраться до текста реплик.

## Output

При предложениях по UI явно разделяй: **canvas layer** (Scene, Ending, transitions) и **inspector** (dialogue, choices, conditions, effects).
