import type { CollectionConfig } from 'payload'

import { authenticatedCreateUpdateDelete } from '../access/isAuthenticated'

const conditionKinds = [
  { label: 'Флаг', value: 'flag' },
  { label: 'Навык', value: 'skill' },
  { label: 'Отношение с персонажем', value: 'relationship' },
] as const

const operators = [
  { label: '==', value: 'eq' },
  { label: '!=', value: 'neq' },
  { label: '>=', value: 'gte' },
  { label: '<=', value: 'lte' },
  { label: '>', value: 'gt' },
  { label: '<', value: 'lt' },
] as const

export const Conditions: CollectionConfig = {
  slug: 'conditions',
  admin: {
    group: 'Logic',
    defaultColumns: ['kind', 'group', 'operator'],
  },
  access: {
    read: () => true,
    ...authenticatedCreateUpdateDelete,
  },
  fields: [
    {
      name: 'group',
      type: 'relationship',
      relationTo: 'condition-groups',
      required: true,
      index: true,
    },
    {
      name: 'kind',
      type: 'select',
      required: true,
      options: [...conditionKinds],
    },
    {
      name: 'flagDefinition',
      type: 'relationship',
      relationTo: 'flag-definitions',
      admin: {
        condition: (_, siblingData) => siblingData?.kind === 'flag',
      },
    },
    {
      name: 'skillDefinition',
      type: 'relationship',
      relationTo: 'skill-definitions',
      admin: {
        condition: (_, siblingData) => siblingData?.kind === 'skill',
      },
    },
    {
      name: 'character',
      type: 'relationship',
      relationTo: 'characters',
      admin: {
        condition: (_, siblingData) => siblingData?.kind === 'relationship',
      },
    },
    {
      name: 'operator',
      type: 'select',
      required: true,
      options: [...operators],
    },
    /**
     * Универсальное значение для сравнения (число, bool, строка).
     * Runtime интерпретирует по kind/operator.
     */
    {
      name: 'value',
      type: 'json',
      required: true,
    },
  ],
}
