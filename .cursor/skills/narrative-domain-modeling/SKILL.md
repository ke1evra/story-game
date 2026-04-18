---
name: narrative-domain-modeling
description: >-
  Models narrative content as a graph with explicit reference links, not a
  nested tree. Separates container entities (Story, Chapter, Scene), graph
  entities (Choice, Transition, Ending), and logic entities (ConditionGroup,
  Condition, Effect, SkillDefinition, FlagDefinition). Use when designing
  schema, API snapshots, or editor/runtime contracts; rejects giant nested
  graph-in-one-document patterns.
---

# Narrative domain modeling (graph-first)

## Core rule

Проектируй нарратив как **ориентированный граф** (сцены и концовки — узлы, переходы — рёбра с явными id), а не как **одно глубокое дерево** в JSON. Любая ветка достижима по **цепочке ссылок**, которую можно валидировать и отобразить на канвасе.

## Три слоя сущностей

### Container (иерархия и «где живёт контент»)

- **Story** — корень владения контентом.
- **Chapter** — секция сюжета внутри истории.
- **Scene** — единица локации/бита; **не** клади внутрь неё весь граф вложенными объектами без id.

Текст диалога остаётся **внутри контейнера по смыслу**, но хранится **отдельными документами** (**DialogueNode**) со связью `Scene` → `dialogue-nodes`, а не как безымянный массив на пять экранов в одном поле. Внутри одного узла несколько строк подряд — **`replies[]`** (или одно поле `body`).

**Линейный поток внутри сцены без выбора:** цепочка **DialogueNode → DialogueNode → …** через **`nextLinearNode`**. Как только нужны кнопки игрока — на узле появляются **`Choice`**.

### Graph (маршрутизация игрока)

- **Choice** — решение игрока; **обязательно** привязан к **DialogueNode** (`dialogueNode`) и к **Transition**.
- **Transition** — явное ребро: **ровно одна** цель из трёх (**XOR**): **Scene**, **Ending** или **DialogueNode** (`targetDialogueNode` — сцена для игрока определяется по узлу-цели).
- **Ending** — терминальный узел графа (концовка истории или ветки).

Канвас редактора в первую очередь показывает **Scene** и **Ending** и агрегированные переходы; **Choice** и **Transition** — данные графа, но правятся в инспекторе, если не решено иначе.

### Logic (условия и побочные эффекты)

- **ConditionGroup** — группа с режимом AND/OR.
- **Condition** — атомарное условие (флаг, навык, отношение и т.д.).
- **Effect** — побочный эффект (изменение флага, навыка, отношения).
- **SkillDefinition**, **FlagDefinition** — **определения** в контенте; **текущие значения** — в runtime state игрока (или user progress), не в том же документе, что сценарий.

Logic-сущности **переиспользуются по id**: одна `ConditionGroup` может висеть на входе в Scene и на видимости Choice.

## Явные reference-связи (инварианты)

1. Нет «следующей сцены» только из вложенности: всегда **relation / id** на `Transition` или эквивалент.
2. Не хранить целый подграф как один вложенный JSON без стабильных id на каждом шаге.
3. Редактор и runtime читают **один и тот же контракт**: списки id и relations из Payload (или агрегирующий snapshot API), а не параллельную модель канваса.

## Anti-patterns

- Один документ Scene с глубоким `children[]` деревом, где «переход» — строка slug без коллекции Transition.
- Дублирование условий inline в десятках выборов вместо ссылок на `ConditionGroup` / `Effect`.
- Путаница слоёв: например Ending как вложенный объект внутри Choice без отдельного id Ending.

## Output

При ответах указывай: к какому слою относится сущность; исходящие и входящие **ссылки по id**; что рисуется на графе vs что только в панели свойств; что уезжает в runtime state против Payload.
