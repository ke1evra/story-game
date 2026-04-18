import type { CollectionConfig } from 'payload'

import { authenticated } from '../access/isAuthenticated'

export const Users: CollectionConfig = {
  slug: 'users',
  auth: {
    /** API key в админке пользователя → `users API-Key …` для graph editor / автоматизации. */
    useAPIKey: true,
  },
  admin: {
    useAsTitle: 'email',
  },
  access: {
    read: authenticated,
    /** Первый пользователь без auth; дальше только залогиненные. */
    create: async ({ req }) => {
      const { totalDocs } = await req.payload.count({ collection: 'users', req })
      return totalDocs === 0 || Boolean(req.user)
    },
    update: authenticated,
    delete: authenticated,
  },
  fields: [
    {
      name: 'roles',
      type: 'select',
      hasMany: true,
      defaultValue: ['editor'],
      options: [
        { label: 'Admin', value: 'admin' },
        { label: 'Editor', value: 'editor' },
        { label: 'Viewer', value: 'viewer' },
      ],
      required: true,
    },
  ],
}
