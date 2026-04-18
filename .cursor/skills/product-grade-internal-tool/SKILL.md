---
name: product-grade-internal-tool
description: >-
  Treats the narrative editor as a product for an internal team (writers,
  editors, game designers), not a throwaway demo. Expectations include roles and
  permissions, draft vs published workflows, content versioning, graph and
  schema validation, preview, playtest flows, and auditability (who changed
  what, when). Use when designing editor UX, Payload access, release process, or
  prioritizing features; avoid toy UI that breaks under real multi-user authoring.
---

# Product-grade internal tool

## Принцип

Редактор — **рабочий инструмент** для **внутренней команды** (сценаристы, контент-редакторы, геймдизайнеры, возможно продюсеры). Интерфейс и процессы проектируются так, чтобы выдерживать **ежедневную нагрузку**, **несколько ролей**, **черновики и публикацию**, а не «красивое демо на одну сессию».

## Обязательные измерения продукта

| Измерение | Что учитывать |
|-----------|----------------|
| **Роли** | Кто видит/редактирует/публикует; различие viewer vs editor vs admin в Payload `access` и в UI (скрытие действий, read-only режимы). |
| **Draft / publish** | Явное разделение черновика и опубликованного контента; в UI — бейджи, фильтры «смотреть как игрок» vs «как автор»; runtime только published (или явный preview-build). |
| **Versioning** | Payload `versions` где нужно; возможность отката/сравнения или хотя бы аудит «последнее изменение»; не терять историю молча. |
| **Validation** | Непрерывная обратная связь: список ошибок, блокирующие vs предупреждения; связь с `validation-by-design` / `graph-validation`. |
| **Preview** | Быстрый просмотр сцены/ветки с моком state (флаги/навыки) без публикации всей истории. |
| **Playtest** | Сценарий «прогнать как игрок» на черновике или тестовой сборке; шаринг ссылки/сессии внутри команды (по мере готовности). |
| **Auditability** | Кто изменил документ, когда; корреляция с publish; логи критичных действий при необходимости (Payload + приложение). |

## Не допускать

- Экраны без **empty / loading / error** состояний для реальных API.
- Сохранение без индикации успеха/ошибки; потеря данных при переключении режима.
- UI, который **ломается** при втором пользователе или при истории версий.
- Превью только «на моках», если команда не может проверить реальный контент из Payload.

## Связь со скилы

- `payload-first-core` — SoT, drafts, access, hooks.
- `mvp-discipline` — не раздувать v1, но **внутренний продукт** ≠ «только прототип без publish».
- `narrative-canvas-editor-ui`, `canvas-editor-boundaries` — структура экрана.
- `technical-product-manager` — когда что в Phase 1 vs 2, но bar качества остаётся **internal tool**, не hackathon.

## Output

При проектировании фичи указывай: **роль пользователя**, влияние на **draft/publish**, нужна ли запись в **аудит**, как **валидатор** и **preview/playtest** ведут себя в этом потоке.
