import type { CollectionConfig } from 'payload'

import { authenticated, authenticatedCreateUpdateDelete } from '../access/isAuthenticated'

export const Chapters: CollectionConfig = {
  slug: 'chapters',
  admin: {
    useAsTitle: 'title',
    group: 'Narrative',
    defaultColumns: ['title', 'story', 'order'],
  },
  versions: { drafts: true },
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
    { name: 'title', type: 'text', required: true },
    {
      name: 'order',
      type: 'number',
      required: true,
      defaultValue: 0,
      admin: { description: 'Порядок внутри истории.' },
    },
  ],
}
