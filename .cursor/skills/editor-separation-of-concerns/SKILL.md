---
name: editor-separation-of-concerns
description: >-
  Separates domain model, persistence model (Payload shape), runtime player
  model, and editor UI state. Forbids mixing canvas coordinates, narrative
  logic, and persisted story structure in one conceptual blob. Canvas metadata
  (node positions, zoom, collapsed groups, editor-only flags) may persist
  separately from narrative logic or in clearly scoped Payload fields that
  runtime ignores. Use when structuring editor code, API DTOs, or debating
  where zoom and positions live.
---

# Editor separation of concerns

## Четыре слоя (не смешивать в одном типе «всё сразу»)

| Слой | Что это | Примеры |
|------|---------|---------|
| **Domain model** | Смысл сюжета и правил: **Scene**, **Choice**, **Transition**, **Ending**, условия, эффекты — без привязки к пикселям и без деталей HTTP. |
| **Persistence model** | Как это **лежит в Payload**: коллекции, поля, relations, draft/version. Может включать **поля только для редактора**, если они явно не семантика сюжета. |
| **Runtime model** | Что **потребляет игра**: published snapshot + интерпретация переходов/условий; **state игрока** (флаги, навыки) отдельно от авторского контента. |
| **Editor UI state** | **Эфемерное или чисто визуальное**: выделение, режим панели, **zoom/pan**, drag в процессе, локальный undo стека UI; опционально **сохраняемые префеты вида** (см. ниже). |

## Не смешивать

- **Визуальные координаты канваса** (позиции нод, zoom) с **нарративной логикой** (куда ведёт Transition, какие условия на Choice).
- **Структуру persisted контента** (что пойдёт в runtime) с **временным состоянием React** (что подсвечено, что открыто в аккордеоне), если только это не осознанный autosave префетов.

## Canvas metadata vs narrative logic

Метаданные редактора **можно хранить отдельно** от логики сюжета:

- **Node positions** — поля вроде `editorPosition` на Scene/Ending в Payload (persistence) **или** отдельная коллекция/global «layout per chapter»; **runtime не обязан** их читать.
- **Zoom / viewport** — по умолчанию **только editor UI state** (память сессии или `localStorage`); редко — сохранение в user-prefs global.
- **Collapsed groups** / **editor-only flags** — UI state или отдельный документ префетов; не влияют на валидатор сюжета и на движок.

Явно документируй: **какие поля игнорирует runtime** и **какие поля участвуют в graph-validator**.

## Типы и модули

- В `packages/types` (или в приложениях) разводи типы: `NarrativeDomain*`, `PayloadScene` (persistence), `RuntimeStoryPack`, `EditorUiState` / `EditorViewportState`.
- Маппинг **Persistence → Domain** и **Domain → Runtime** — отдельные чистые функции; не тащить `x/y` в runtime pack без нужды.

## Связь с другими скилы

- `payload-first-core` — SoT в Payload; метаданные редактора не создают второй истины, но **семантически** отделены от сюжета.
- `canvas-editor-boundaries` — что на канвасе; этот скил — **какие данные** за этим стоят.
- `validation-by-design` — валидировать **нарративный** граф; позиции нод не «чинят» битый Transition.

## Output

При проектировании API и папок явно указывай: к какому из четырёх слоёв относится поле или стейт; игнорирует ли его runtime; где живёт zoom/positions.
