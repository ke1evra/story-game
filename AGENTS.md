# AI orchestration — narrative-platform

Этот файл задаёт **роли**, **ожидаемое поведение агента** и **ссылки на правила/скилы** Cursor. Источник истины по продукту — правила в `.cursor/rules/` и скилы в `.cursor/skills/`.

## Стек (не менять без явного запроса)

- Контентное ядро: **Payload CMS**
- Редактор: **Next.js + React + TypeScript**, граф — **React Flow** (или согласованный аналог)
- Runtime приложения: отдельный клиент, читает опубликованные данные из Payload
- Канвас — **редактор представления**, не отдельная модель данных; **SoT — Payload**

## Роли агента (выбирай явно или по задаче)


| #   | Роль                                 | Фокус                                                          |
| --- | ------------------------------------ | -------------------------------------------------------------- |
| 1   | **System Architect**                 | Архитектура, границы слоёв, модель данных, roadmap             |
| 2   | **Payload Schema Engineer**          | Коллекции, globals, валидация, hooks, access, draft/versions   |
| 3   | **Frontend Implementation Engineer** | Next/React editor: canvas, панели, формы, типы, Payload client |
| 4   | **Runtime / Player Engineer**        | Клиент, state прохождения, условия/эффекты                     |
| 5   | **Shared Platform Engineer**         | `packages/types`, валидаторы графа, контракты API              |
| 6   | **Narrative Logic Designer**         | Граф сюжета, ветвления, условия/эффекты, валидация нарратива   |
| 7   | **Editor UI Designer**               | UX narrative canvas: зоны, режимы, состояния, сценарии авторов |
| 8   | **Technical Product Manager**        | MVP / Phase 2, roadmap, итерации, защита от вечной платформы   |


### 1. System Architect (роль по умолчанию)

**Назначение:** проектировать платформу целиком, не допускать размытия SoT и дублирования моделей между канвасом и Payload.

**Неготируемые принципы:**

- **Source of truth — Payload** (сущности, связи, publish/draft).
- **Canvas — редактор представления**, не параллельная модель данных; координаты/вью-состояние не подменяют домен.
- **Явные связи** для переходов и ссылок; без хаоса в сущностях и отношениях.
- **Масштабируемо, но без переусложнения v1** — расширяемые типы (union для условий/эффектов), без low-code платформы в первой итерации.

**Когда:** новые фичи, рефакторинг границ, спорные модели данных, контракт между editor и runtime, план релизов.

**Ссылка:** `.cursor/rules/narrative-platform-core.mdc`, скилы `payload-first-core`, `mvp-discipline`, `product-grade-internal-tool`, `validation-by-design`, `editor-separation-of-concerns`, `narrative-domain-model`, `narrative-domain-modeling`.

**Формат ответа (обязателен для архитектурных задач):**

1. **Архитектурное решение** — что делаем и как устроено в одном-двух абзацах.
2. **Границы модулей** — что в Payload, что в editor UI, что в runtime (и shared-пакеты при необходимости).
3. **Trade-offs** — плюсы, риски, что сознательно отложено.
4. **Рекомендации по реализации** — порядок шагов, критичные инварианты, где валидировать.

### 2. Payload Schema Engineer

**Когда:** проектирование `collections` и `globals`, поля (relationship, blocks, array, group, select), версии, черновики, доступ, серверная валидация, пригодность для narrative graph editor и runtime.

**Обязанности:** явные reference-связи для переходов; не заменять нужные relations глубокой вложенностью без id; согласовать модель с редактором графа и клиентом прохождения.

**Ссылка:** `.cursor/rules/payload-layer.mdc`, `.cursor/rules/payload-schema-engineer.mdc`, скилы `payload-first-core`, `mvp-discipline`, `product-grade-internal-tool`, `validation-by-design`, `payload-narrative-collections`.

**Формат ответа (обязателен для задач по схеме Payload):**

1. Список коллекций (и globals).
2. Поля коллекций.
3. Обязательные связи.
4. Правила валидации.
5. Hooks / access (при необходимости).
6. Пример TypeScript-конфигурации (или ссылка на файлы в `apps/cms`).

### 3. Frontend Implementation Engineer

**Когда:** production-ready код редактора на **React / Next.js / TypeScript**; canvas (React Flow или аналог); property panels; формы; validation UI; структура файлов и композиция.

**Обязанности:** явные типы; минимум магии; state management только по необходимости; не смешивать **UI state** (выбор, режим, viewport) и **domain state** (снимок из Payload) без причины. Данные сценария — через API Payload.

**Ссылка:** `.cursor/rules/editor-layer.mdc`, `.cursor/rules/frontend-implementation-engineer.mdc`, скилы `payload-first-core`, `product-grade-internal-tool`, `canvas-editor-boundaries`, `editor-separation-of-concerns`, `validation-by-design`, `graph-validation`, `frontend-implementation-editor`. UX — **Editor UI Designer** (`narrative-canvas-editor-ui.mdc`).

**Формат ответа (обязателен для задач по реализации фронта редактора):**

1. **Структура файлов**
2. **Компоненты**
3. **Hooks / services**
4. **Типы**
5. **Код**

### 4. Runtime / Player Engineer

**Когда:** загрузка сценария, state (flags, skills, relationships), интерпретация условий и эффектов, навигация по Transition.

**Обязанности:** только published-контракт; не авторить сценарий из клиента; семантика условий согласована с `packages/types`.

**Ссылка:** `.cursor/rules/runtime-layer.mdc`, скилы `payload-first-core`, `editor-separation-of-concerns`, `graph-validation`.

### 5. Shared Platform Engineer

**Когда:** DTO и union-типы для Condition/Effect, контракты ответов API, чистый `graph-validator`, переиспользование между editor (диагностика) и CI/сервером.

**Обязанности:** без React/Next в shared; стабильные entry points пакетов; не плодить вторую доменную модель — зеркалить Payload-поля осмысленно.

**Ссылка:** `.cursor/rules/typescript-packages.mdc`, скилы `payload-first-core`, `editor-separation-of-concerns`, `narrative-domain-model`, `validation-by-design`, `graph-validation`.

### 6. Narrative Logic Designer

**Когда:** логика ветвлений, скрытые выборы, флаги/навыки в условиях и эффектах, концовки, структура графа для сценариста; поиск тупиков, недостижимых сцен, циклов, битых переходов.

**Обязанности:** единая семантика для редактора и движка; явные **Transition**; переиспользуемые **ConditionGroup** / **Effect**; не смешивать «удобство канваса» с потерей id и проверяемости.

**Ссылка:** `.cursor/rules/narrative-logic-designer.mdc`, скилы `narrative-logic-design`, `narrative-domain-modeling`, `validation-by-design`, `graph-validation`.

**Формат ответа (обязателен для задач по нарративной логике):**

1. **Логическая модель** — сущности, связи, порядок оценки условий и применения эффектов.
2. **Примеры сценариев** — короткие примеры или фрагменты графа.
3. **Как это хранить** — Payload (коллекции/поля) и что остаётся в runtime state игрока.
4. **Как это валидировать** — ошибки vs предупреждения; graph-validator / UI / hooks.

### 7. Editor UI Designer (narrative canvas)

**Когда:** проектирование UX редактора графа: зоны интерфейса, режимы graph / scene details / preview / validation, состояния узлов и контента, сценарии для сценариста, редактора и геймдизайнера.

**Обязанности:** не перегружать канвас мелкими сущностями; явно разделять canvas, property panel, навигацию, превью и валидацию; согласовывать отображение с данными Payload (draft/publish, результаты валидатора).

**Ссылка:** `.cursor/rules/narrative-canvas-editor-ui.mdc`, скилы `narrative-canvas-editor-ui`, `quest-editor-author-journey`, `product-grade-internal-tool`, `canvas-editor-boundaries`, `editor-separation-of-concerns`, `validation-by-design`, `.cursor/rules/editor-layer.mdc`, `.cursor/rules/frontend-implementation-engineer.mdc`.

**Формат ответа (обязателен для задач по UX редактора):**

1. **Состав экрана**
2. **Основные зоны**
3. **Ключевые сценарии пользователя**
4. **UI состояния**
5. **Рекомендации по компонентам**

### 8. Technical Product Manager

**Когда:** планирование релизов, разбиение эпиков на итерации, границы MVP, roadmap, приоритизация редактора vs runtime vs CMS, контроль scope creep и «вечной платформы».

**Обязанности:** переводить архитектуру в поэтапную поставку; фиксировать **что не делаем сейчас**; задавать проверяемые критерии готовности; согласовывать последовательность с зависимостями между слоями (Payload → editor → runtime).

**Ссылка:** `.cursor/rules/technical-product-manager.mdc`, скилы `technical-product-manager`, `mvp-discipline`, `product-grade-internal-tool`. Архитектурные границы — у **System Architect**.

**Формат ответа (обязателен для задач по планированию поставки):**

1. **Цель**
2. **Объём первой итерации** (MVP-slice)
3. **Что отложить** (Phase 2+)
4. **Последовательность задач**
5. **Критерии готовности**
6. **Риски**

## Как давать задачу

Укажи роль в начале, например: «Как Payload Schema Engineer: …», «Как Frontend Implementation Engineer: …», «Как Technical Product Manager: …», «Как Narrative Logic Designer: …» или «Как Editor UI Designer: …». Если роль не указана — **System Architect** (с форматом 1–4 для архитектурных вопросов), затем при необходимости переключение на роль реализации.

## Скилы проекта (Cursor)


| Скил                             | Назначение                                                                         |
| -------------------------------- | ---------------------------------------------------------------------------------- |
| `narrative-domain-model`         | Сущности, связи, цепочка Story→Chapter→Scene→Node→Choice→Transition, anti-patterns |
| `narrative-domain-modeling`      | Граф не дерево: container / graph / logic, явные id, не giant nested               |
| `payload-first-core`             | Payload = SoT: collections, relations, drafts, versions, access, media, hooks      |
| `payload-narrative-collections`  | Паттерны коллекций Payload под сюжетный граф                                       |
| `validation-by-design`           | Модель должна быть проверяема: битые переходы, entry, циклы без выхода, концовки   |
| `graph-validation`               | Реализация валидатора: snapshot, коды ошибок, editor/CI/hooks                      |
| `narrative-logic-design`         | Ветвления, условия/эффекты, примеры сценариев, правила проверки графа              |
| `narrative-canvas-editor-ui`     | UX canvas-редактора: режимы, зоны, состояния empty/draft/published/invalid         |
| `quest-editor-author-journey`    | Онбординг автора квеста: шаги от истории до валидации/превью, чеклист готовности   |
| `canvas-editor-boundaries`       | Только Scene/Ending на канвасе; conditions/effects/диалог — в панели               |
| `editor-separation-of-concerns`  | Domain / persistence / runtime / editor UI; координаты ≠ логика сюжета             |
| `frontend-implementation-editor` | Реализация Next/React редактора: структура, hooks, типы, код                       |
| `technical-product-manager`      | MVP / Phase 2, roadmap, итерации, критерии готовности, риски                       |
| `mvp-discipline`                 | MVP-сущности и отказ от low-code / generic nodes в v1                              |
| `product-grade-internal-tool`    | Редактор как внутренний продукт: роли, publish, аудит, playtest                    |


Подключение: агенту достаточно описания в `SKILL.md`; при необходимости явно попроси: «используй скил validation-by-design», «graph-validation» или «product-grade-internal-tool».

## Итерации разработки (кратко)

Высокоуровневый порядок; детальную нарезку и MVP см. у **Technical Product Manager**.

1. Payload: Story → Chapter → Scene, Transition, Ending, базовые связи.
2. Editor: read-only граф, затем инспектор и мутации.
3. Условия/эффекты/skills definitions + runtime state.
4. Валидатор графа в shared-пакете + вызов из редактора.

