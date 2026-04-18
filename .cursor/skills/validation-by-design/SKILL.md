---
name: validation-by-design
description: >-
  Requires every narrative domain model to be automatically validatable. Design
  must anticipate checks for broken transitions, unreachable scenes, dead ends,
  cycles without exit, invalid conditions, missing start scenes, and endings
  that cannot be reached. Use when modeling schemas, graph semantics, or
  authoring UX; always plan how the graph will be validated in code (shared
  validator, editor, hooks). Implementation patterns live in skill graph-validation.
---

# Validation by design

## Принцип

**Любая narrative-модель должна быть валидируема.** Если сущность или связь нельзя проверить алгоритмически по данным из Payload (или агрегирующего snapshot), модель слишком размыта или не хватает явных id/инвариантов.

При проектировании **сразу** отвечай на вопрос: *какой автоматический прогон это поймает и с каким кодом ошибки?*

## Обязательные классы проверок

| Тема | Суть проверки | Типичный уровень |
|------|----------------|------------------|
| **Broken transitions** | `Transition` без ровно одной цели; target id не существует; `Choice` без `Transition` | error |
| **Unreachable scenes** | Сцена не достижима от **стартовых** сцен главы (entry / `isChapterEntry` / явный список) | warn (иногда error по политике) |
| **Dead ends** | Сцена без исходящих переходов (нет ни одного пути к другой Scene/Ending через Choice/linear flow), кроме явно помеченных терминальных сцен | warn |
| **Cycles without exit** | Сильно связный компонент только из Scene без пути к **какому-либо** Ending (все обходы остаются в цикле сцен) | warn или error по продукту |
| **Invalid conditions** | `Condition` ссылается на несуществующий flag/skill/character; несовместимость `kind` и полей; пустая или противоречивая группа | error |
| **Missing start scene** | В главе нет ни одной entry-сцены или не задан контракт «откуда вход» | error |
| **Ending not reachable** | `Ending` не входит в достижимое множество от entry главы/истории | warn или error |

Точная политика **error vs warn** фиксируется продуктом; в скиле важно **не забывать** класс проблемы при дизайне.

## Где выполнять валидацию

1. **`packages/graph-validator`** — чистые функции, один входной snapshot, воспроизводимый результат; юнит-тесты на фикстурах.
2. **Редактор** — список issues, focus на узел, бейджи на canvas (см. `canvas-editor-boundaries`).
3. **Payload** — `beforeChange` / field `validate` для инвариантов, которые **нельзя** сохранять (XOR target у Transition и т.д.).
4. **Опционально CI** — прогон валидатора по экспорту/snapshot перед merge.

## Связь с моделью

- Явные **id** и **relations** (см. `narrative-domain-modeling`, `payload-first-core`) — предусловие автоматической проверки.
- Условия и эффекты — ограниченные **схемы** (MVP: `mvp-discipline`), чтобы «invalid conditions» были определимы.

## Скил `graph-validation`

Там — **как** реализовать: формат входа, структура `{ level, code, message, entityId }`, разделение baseline vs warnings.

## Output

При предложении новой сущности или правила всегда добавляй подсекцию **«Валидация»**: перечень проверок, коды, error/warn, где исполняется (validator / hook / UI).
