---
name: graph-validation
description: >-
  Validates narrative graphs (broken references, dead ends, unreachable scenes,
  invalid transitions, cycles without exit to an ending, invalid conditions,
  missing start scenes, unreachable endings). Use when implementing validators,
  editor diagnostics, or CI checks for story content exported from Payload.
  Design-time checklist for what must be checkable is in skill validation-by-design.
---

# Graph validation

## Instructions

1. **Вход:** нормализованный снимок — множества id Scene/Ending/Transition/Choice и маппинги источник→цель. Без привязки к React Flow.
2. **Обязательные проверки (baseline):**
   - все ссылки указывают на существующие id;
   - у каждого `Transition` ровно один из `targetScene` / `targetEnding`;
   - у каждой `Choice` есть валидный `Transition`;
   - стартовые сцены главы помечены или задан список entry — от них считать достижимость (**missing start** = error);
   - при наличии данных условий в snapshot — **invalid conditions** (битые ref, несовместимый kind);
   - **ending not reachable** от entry (для каждого Ending в scope или для обязательных концовок);
   - **cycles without exit:** компонент сцен без пути к Ending (продуктово error или warn).
3. **Предупреждения (не обязательно fail):** простые циклы с выходом к Ending; сцены без исходящих переходов (**dead ends**); **unreachable** сцены от entry.
4. **Реализация:** чистые функции в `packages/graph-validator`, юнит-тесты на фикстурах; редактор вызывает и показывает список с переходом к узлу по id.
5. **Сервер:** дублировать критичные инварианты в Payload hooks там, где нельзя сохранить битый контент.

## Output формат

Возвращай массив `{ level: 'error' | 'warn', code: string, message: string, entityId?: string }` для единообразного UI.
