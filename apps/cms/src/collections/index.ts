import type { CollectionConfig } from 'payload'

import { Characters } from './Characters'
import { Chapters } from './Chapters'
import { Choices } from './Choices'
import { ConditionGroups } from './ConditionGroups'
import { Conditions } from './Conditions'
import { DialogueNodes } from './DialogueNodes'
import { Effects } from './Effects'
import { FlagDefinitions } from './FlagDefinitions'
import { Media } from './Media'
import { Scenes } from './Scenes'
import { SkillDefinitions } from './SkillDefinitions'
import { Stories } from './Stories'
import { Transitions } from './Transitions'
import { Users } from './Users'

export const collections: CollectionConfig[] = [
  Users,
  Media,
  Stories,
  Chapters,
  Scenes,
  Characters,
  SkillDefinitions,
  FlagDefinitions,
  ConditionGroups,
  Conditions,
  Effects,
  Transitions,
  DialogueNodes,
  Choices,
]
