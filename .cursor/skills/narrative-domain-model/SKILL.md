---
name: narrative-domain-model
description: >-
  Designs narrative entities (Story, Chapter, Scene, Transition, Ending, Choice,
  Condition, Effect, skills/flags definitions) and explicit graph relations for
  Payload + editor + runtime. Use when modeling content schema, planning
  collections, or avoiding duplicate sources of truth between canvas and API.
  For container vs graph vs logic layers and graph-not-tree framing, prefer
  skill narrative-domain-modeling.
---

# Narrative domain model

Слои **container / graph / logic** и запрет giant nested graphs — в скиле **`narrative-domain-modeling`**.

## Цепочка прохождения (как читать модель)

Сверху вниз по контейнерам и потоку внутри сцены:

**История (Story) → Глава (Chapter) → Сцена (Scene) → Узлы диалога (DialogueNode) → при ветвлении: Выбор (Choice) → Переход (Transition) → цель: другой узел / другая сцена / концовка.**

- **Внутри сцены без выбора игрока** узлы могут идти цепочкой **Узел → Узел → Узел** через поле **`nextLinearNode`** (линейное продолжение на том же шаге сценария, без кнопок).
- **Несколько реплик подряд** в одном узле — массив **`replies`** на документе `dialogue-nodes` (или legacy одно поле `body`); это не отдельные узлы графа.
- **Ветвление** появляется, когда на узле есть **`Choice`**: каждый выбор ссылается на **`Transition`**, у которого **ровно одна** цель из трёх: **`targetScene`**, **`targetEnding`** или **`targetDialogueNode`** (переход к узлу; активная сцена берётся из узла-цели).

Редактор графа рисует крупные узлы **Scene / Ending** и рёбра, соответствующие выборам; детали диалога и привязка выбора к узлу — в данных Payload и панели свойств.

## Instructions

1. **Переходы всегда явные:** `Choice` → `Transition` → ровно одна из целей: `targetScene` **или** `targetEnding` **или** `targetDialogueNode` (валидация XOR на сервере). Не полагаться на вложенный JSON «следующая сцена» без id цели.
2. **Разделяй определения и состояние:** `SkillDefinition` / `FlagDefinition` в Payload; текущие значения навыков и флагов — в runtime (или отдельная коллекция user progress), не смешивать в одном документе сценария.
3. **Канвас не расширяет модель:** координаты узлов — опциональные поля на Scene/Ending для редактора; не вводить отдельную таблицу «нод» без связи с Payload id.
4. **Условия и эффекты:** переиспользуемые группы (`ConditionGroup` + список `Condition`); эффекты — дискриминированный union (тип + payload). Типы дублировать в `packages/types`.
5. **MVP:** сначала связность Story → Chapter → Scene и Transition/Ending; затем диалоги и выборы внутри Scene; затем условия на входе и на выборе.

## Anti-patterns

- Дублировать граф в `localStorage` редактора как источник правды.
- Хранить условия только в React state без сохранения в Payload.
- Плодить сущности «для экрана» вместо доменных коллекций.

## Output

При проектировании выдавай: список сущностей, связи (1-N, N-1), что в Payload, что в runtime state, и где валидировать инварианты.
