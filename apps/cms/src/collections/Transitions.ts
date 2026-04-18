import type { CollectionConfig } from 'payload'

import { authenticated, authenticatedCreateUpdateDelete } from '../access/isAuthenticated'
import { validateTransitionTargets } from './hooks/validateTransitionTargets'

export const Transitions: CollectionConfig = {
  slug: 'transitions',
  admin: {
    useAsTitle: 'editorLabel',
    group: 'Narrative',
    description: 'Явная связь выбора → сцена, концовка или узел диалога.',
  },
  versions: { drafts: true },
  access: {
    read: () => true,
    ...authenticatedCreateUpdateDelete,
  },
  hooks: {
    beforeChange: [validateTransitionTargets],
  },
  fields: [
    {
      name: 'editorLabel',
      type: 'text',
      admin: {
        description: 'Короткая подпись на рёбрах графа в редакторе.',
      },
    },
    {
      name: 'targetScene',
      type: 'relationship',
      relationTo: 'scenes',
      index: true,
    },
    {
      name: 'targetDialogueNode',
      type: 'relationship',
      relationTo: 'dialogue-nodes',
      index: true,
      admin: {
        description:
          'Переход к конкретному узлу диалога (часто в той же сцене). Сцена берётся из узла. Взаимоисключимо с targetScene.',
      },
    },
  ],
}
