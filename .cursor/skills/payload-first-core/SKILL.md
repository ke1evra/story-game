---
name: payload-first-core
description: >-
  Treats Payload CMS as the single source of truth for narrative content: all
  key entities and relations live in Payload collections with relationships,
  drafts, versions, access control, uploads/media, and server-side validation
  hooks. The canvas editor must not maintain an independent domain model that
  can diverge from Payload. Use when designing storage, editor sync, API
  boundaries, or when tempted to duplicate the graph in client-only state.
---

# Payload-first core

## Source of truth

**Payload** — единственный авторитетный слой для контента сценария. Редактор и runtime **читают и изменяют сюжет только через Payload** (REST/Local API/GraphQL и кастомные endpoints), а не через параллельную модель.

## Что обязательно в Payload

| Область | Назначение |
|---------|------------|
| **Collections** | Доменные документы (Story, Scene, Transition, Choice, …), не «обёртки под экран». |
| **Relations** | Явные `relationship` / polymorphic там, где нужно; целостность ссылок проверяема. |
| **Drafts** | Черновики авторинга в Payload; редактор работает с `_status` / draft API согласно политике продукта. |
| **Versions** | История изменений контента там, где включено в коллекциях; не подменять отдельной VCS в UI без синка. |
| **Access control** | Кто создаёт/публикует/читает — в `access` коллекций и globals; не дублировать как единственную защиту в клиенте. |
| **Media** | Upload-коллекции и связи на медиа из сцен/персонажей; бинарники не «висят» только в памяти редактора. |
| **Validation hooks** | Критичные инварианты (`beforeChange`, field `validate`, custom errors) на сервере; UI валидирует для UX, но не как единственный страж. |

## Canvas editor

- Канвас — **представление и удобное редактирование** полей, которые **уже лежат в Payload** (включая `editorPosition` и т.п.). Семантически отделяй **метаданные вида** от **нарративной логики** (скил `editor-separation-of-concerns`).
- Запрещена **независимая доменная модель** в клиенте (отдельный граф в памяти/localStorage), которая может **разойтись** с API после сохранения или параллельного редактирования.
- Допустимы: **UI state** (выделение, zoom, режим панели), **кэш запросов** (React Query и т.д.), **оптимистичные обновления**, если они **сводятся к мутациям Payload** и откатываются при ошибке.

## Runtime

- Игровой клиент потребляет **опубликованный** (или согласованный) контракт из Payload; **значения флагов/навыков прохождения** — в state игрока, не в документе сценария.

## Anti-patterns

- Сохранять «истинный» граф только в `indexedDB` редактора и иногда «синкать» в Payload.
- Два набора id: внутренние react-flow id как SoT вместо id документов Payload.
- Бизнес-правила только в браузере без дублирования в hooks Payload.

## Output

При предложениях по архитектуре явно указывай: какая коллекция/поле в Payload; какие hooks/access; что остаётся исключительно UI state; как избежать расхождения после reload.
