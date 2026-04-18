---
name: payload-narrative-collections
description: >-
  Implements Payload CMS collections, relations, field validation, and access for
  a narrative graph (scenes, transitions, endings). Use when adding or changing
  Payload schemas, hooks, custom routes, or publish/draft behavior for story content.
  Aligns with skill payload-first-core (Payload as single source of truth).
---

# Payload narrative collections

## Instructions

1. **Один документ — одна ответственность:** Scene описывает сцену; Transition — переход; не смешивать десятки несвязанных concerns в одном поле без структуры blocks/array.
2. **Relations вместо сырых строк:** хранить `id` через официальные relation-поля Payload; для deep copy/versioning планировать отдельно (не в MVP без запроса).
3. **Валидация:** `beforeChange` / field `validate` для инвариантов (например ровно один target у Transition). Ошибки — понятные сообщения для сценариста.
4. **Доступ:** роли админки Payload отдельно от игровых механик; имена коллекций стабильны для API runtime.
5. **Агрегация для редактора:** при росте числа запросов добавить custom endpoint `graph snapshot`, не заставлять клиент делать десятки GET.

## Checklist для новой коллекции

- Slug и labels понятны сценаристу.
- Указаны `access` (read/update/create).
- Связи с Story/Chapter индексируемы и не создают циклических обязательных relation без нужды.
- Поля UI-редактора (`editorPosition`) помечены как необязательные и не используются runtime.
