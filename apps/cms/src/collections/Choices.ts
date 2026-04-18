import type { CollectionConfig } from 'payload'

import { authenticated, authenticatedCreateUpdateDelete } from '../access/isAuthenticated'

export const Choices: CollectionConfig = {
  slug: 'choices',
  admin: {
    useAsTitle: 'label',
    group: 'Narrative',
    defaultColumns: ['label', 'dialogueNode', 'transition'],
  },
  versions: { drafts: true },
  access: {
    read: () => true,
    ...authenticatedCreateUpdateDelete,
  },
  fields: [
    {
      name: 'dialogueNode',
      type: 'relationship',
      relationTo: 'dialogue-nodes',
      required: true,
      index: true,
    },
    { name: 'label', type: 'text', required: true },
    {
      name: 'order',
      type: 'number',
      required: true,
      defaultValue: 0,
    },
    {
      name: 'conditionGroup',
      type: 'relationship',
      relationTo: 'condition-groups',
      admin: { description: 'Если задано — выбор виден только при выполнении группы.' },
    },
    {
      name: 'transition',
      type: 'relationship',
      relationTo: 'transitions',
      required: true,
      index: true,
    },
  ],
}
