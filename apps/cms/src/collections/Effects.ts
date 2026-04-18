import type { CollectionConfig } from 'payload'

import { authenticated, authenticatedCreateUpdateDelete } from '../access/isAuthenticated'

export const Effects: CollectionConfig = {
  slug: 'effects',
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
    },
    {
      name: 'kind',
      type: 'select',
      required: true,
      options: [
        { label: 'Установить флаг', value: 'set_flag' },
        { label: 'Изменить навык', value: 'delta_skill' },
        { label: 'Установить отношение', value: 'set_relationship' },
      ],
    },
    {
      name: 'flagDefinition',
      type: 'relationship',
      relationTo: 'flag-definitions',
      admin: {
        condition: (_, siblingData) => siblingData?.kind === 'set_flag',
      },
    },
    {
      name: 'flagValue',
      type: 'checkbox',
      admin: {
        condition: (_, siblingData) => siblingData?.kind === 'set_flag',
      },
    },
    {
      name: 'skillDefinition',
      type: 'relationship',
      relationTo: 'skill-definitions',
      admin: {
        condition: (_, siblingData) => siblingData?.kind === 'delta_skill',
      },
    },
    {
      name: 'skillDelta',
      type: 'number',
      admin: {
        condition: (_, siblingData) => siblingData?.kind === 'delta_skill',
      },
    },
    {
      name: 'character',
      type: 'relationship',
      relationTo: 'characters',
      admin: {
        condition: (_, siblingData) => siblingData?.kind === 'set_relationship',
      },
    },
    {
      name: 'relationshipValue',
      type: 'number',
      admin: {
        condition: (_, siblingData) => siblingData?.kind === 'set_relationship',
      },
    },
  ],
}
