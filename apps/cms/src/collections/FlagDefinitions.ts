import type { CollectionConfig } from 'payload'

import { authenticated, authenticatedCreateUpdateDelete } from '../access/isAuthenticated'

export const FlagDefinitions: CollectionConfig = {
  slug: 'flag-definitions',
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
    },
    { name: 'label', type: 'text', required: true },
    { name: 'description', type: 'textarea' },
  ],
}
