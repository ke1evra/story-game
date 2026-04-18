import type { CollectionConfig } from 'payload'

import { authenticated, authenticatedCreateUpdateDelete } from '../access/isAuthenticated'

export const Stories: CollectionConfig = {
  slug: 'stories',
  admin: {
    useAsTitle: 'title',
    group: 'Narrative',
    description: 'Корневая сущность сценария; главы и прочий контент ссылаются на story.',
  },
  versions: { drafts: true },
  access: {
    read: () => true,
    ...authenticatedCreateUpdateDelete,
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
    },
    {
      name: 'synopsis',
      type: 'textarea',
    },
  ],
}
