---
name: mvp-discipline
description: >-
  Enforces MVP scope for the narrative platform: ship a concrete story graph
  product first without building a universal low-code constructor. First version
  includes Story, Chapter, Scene, dialogue sequence, Choice, Transition, Ending,
  SkillDefinition, FlagDefinition, basic ConditionGroup and Effect. Defers visual
  rule builders, reusable graph macros, advanced automation, and fully generic
  node systems. Use when prioritizing features, reviewing scope creep, or
  designing schema and editor complexity.
---

# MVP discipline

## Принцип

**Первая версия — не универсальный low-code конструктор нарратива.** Сначала вертикальный продукт: автор создаёт историю с ветками и механиками в **фиксированной доменной модели**; расширяемость — через типы и поля Payload, а не через бесконечно настраиваемый движок узлов.

## Входит в MVP (реализовать сначала)

| Область | Содержание |
|---------|------------|
| Контейнеры | **Story**, **Chapter**, **Scene** |
| Диалог | **Dialogue sequence** — линейная или ссылочная цепочка реплик внутри сцены (отдельные документы/поля с явными id, не «магический» визуальный граф каждой строки) |
| Ветвление | **Choice** → **Transition** → **Scene** \| **Ending** |
| Завершение | **Ending** |
| Механики | **SkillDefinition**, **FlagDefinition** |
| Логика | **basic ConditionGroup** (например режим all/any + ограниченный набор видов условий) |
| Последствия | **basic Effect** (ограниченный набор kind: флаг, дельта навыка, и т.д. по согласованию) |

«Basic» означает: **достаточно для реальных сценариев**, без UI-конструктора произвольных правил и без полного покрытия всех будущих игровых систем.

## Явно отложить (Phase 2+)

- **Сложные visual rule builders** (drag-and-drop логики произвольной глубины вместо форм и ограниченных полей).
- **Reusable graph macros** / шаблоны подграфов с параметрами.
- **Advanced automation** (массовые рефакторинги графа, AI-ассистенты, авто-генерация веток как часть MVP).
- **Fully generic node system** (любой тип узла, плагины без схемы Payload, «свой DSL внутри одного поля» как замена коллекций).

## При принятии решений

- Если фича звучит как **платформа для всего** — разбить: что нужно для **одной** опубликованной истории end-to-end, остальное в backlog.
- Расширяемость v1: **явные сущности в Payload** + **union-типы** в TypeScript; не абстрактный executor произвольных нод.

## Связанные скилы

- `technical-product-manager` — нарезка итераций и критерии готовности.
- `narrative-domain-modeling` — граф и слои container / graph / logic.
- `payload-first-core` — всё критичное в Payload.

## Output

При обсуждении объёма явно помечай: **MVP (по списку выше)** vs **отложено**; не предлагать low-code/универсальные системы как обязательные для первой поставки.
