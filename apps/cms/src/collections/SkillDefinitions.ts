import type { CollectionConfig } from 'payload'

import { authenticated, authenticatedCreateUpdateDelete } from '../access/isAuthenticated'

export const SkillDefinitions: CollectionConfig = {
  slug: 'skill-definitions',
  admin: {
    useAsTitle: 'label',
    group: 'Mechanics',
  },
  access: {
    read: () => true,
    ...authenticatedCreateUpdateDelete,
  },
  fields: [
    {
      name: 'story',
      type: 'relationship',
      relationTo: 'stories',
      required: true,
      index: true,
    },
    {
      name: 'key',
      type: 'text',
      required: true,
      index: true,
      admin: { description: 'Стабильный ключ для runtime (например empathy).' },
    },
    { name: 'label', type: 'text', required: true },
    {
      name: 'maxLevel',
      type: 'number',
      defaultValue: 100,
      required: true,
    },
    { name: 'description', type: 'textarea' },
  ],
}
