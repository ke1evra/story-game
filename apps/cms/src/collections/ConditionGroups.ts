import type { CollectionConfig } from 'payload'

import { authenticated, authenticatedCreateUpdateDelete } from '../access/isAuthenticated'

export const ConditionGroups: CollectionConfig = {
  slug: 'condition-groups',
  admin: {
    useAsTitle: 'internalName',
    group: 'Logic',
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
      name: 'internalName',
      type: 'text',
      required: true,
      admin: { description: 'Подпись для сценариста в админке.' },
    },
    {
      name: 'mode',
      type: 'select',
      required: true,
      defaultValue: 'all',
      options: [
        { label: 'Все (AND)', value: 'all' },
        { label: 'Любое (OR)', value: 'any' },
      ],
    },
  ],
}
