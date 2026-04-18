import type { CollectionConfig } from 'payload'

import { authenticatedCreateUpdateDelete } from '../access/isAuthenticated'

export const Media: CollectionConfig = {
  slug: 'media',
  upload: true,
  access: {
    read: () => true,
    ...authenticatedCreateUpdateDelete,
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
    },
  ],
}
