---
name: narrative-logic-design
description: >-
  Designs story graphs, transitions, condition groups, effects, skills and flags,
  and narrative validation (dead ends, unreachable nodes, cycles, broken refs).
  Use when   branching logic, scenario flow, writer-facing rules, or runtime
  interpretation of conditions/effects is discussed. Validation expectations
  for automatable checks are in skill validation-by-design. Always structure
  answers as: logical model, scenario examples, storage mapping, validation strategy.
---

# Narrative logic design

## Instructions

1. Мысли в терминах: **Scene**, **Choice**, **Transition**, **ConditionGroup**, **Effect**, **SkillDefinition**, **FlagDefinition**, **Ending**.
2. **Transition** всегда ведёт к одной цели (сцена или концовка); ветвление только через набор **Choice** (и опционально линейные связи между узлами диалога, если они есть в схеме).
3. **ConditionGroup**: режим `all` / `any`; атомарные условия ссылаются на определения флагов/навыков/отношений; не дублируй семантику в UI без отражения в данных.
4. **Effects**: явный порядок (массив / порядок на сцене); при входе в сцену vs при выборе — разделяй в модели и в хранении.
5. Валидация: отделяй **ошибки** (битые id, два target у transition, выбор без transition) от **предупреждений** (тупик, недостижимая сцена, цикл — часто допустим для новеллы).
6. Ответ всегда из **четырёх секций**: логическая модель; примеры сценариев; хранение (Payload + runtime state); валидация.

## Примеры триггеров для пользователя

- «Проверь граф на тупики и недостижимые сцены»
- «Как смоделировать скрытый выбор при навыке X»
- «Что должно произойти при входе в сцену с двумя эффектами»
