import type { CollectionConfig } from 'payload'

import { authenticated, authenticatedCreateUpdateDelete } from '../access/isAuthenticated'

export const Scenes: CollectionConfig = {
  slug: 'scenes',
  admin: {
    useAsTitle: 'title',
    group: 'Narrative',
    defaultColumns: ['title', 'chapter', 'isChapterEntry'],
  },
  versions: { drafts: true },
  access: {
    read: () => true,
    ...authenticatedCreateUpdateDelete,
  },
  fields: [
    {
      name: 'chapter',
      type: 'relationship',
      relationTo: 'chapters',
      required: true,
      index: true,
    },
    { name: 'title', type: 'text', required: true },
    {
      name: 'slug',
      type: 'text',
      required: true,
      index: true,
      admin: {
        description: 'Уникальность в паре story/chapter обеспечьте процессом или hook (MVP).',
      },
    },
    {
      name: 'background',
      type: 'upload',
      relationTo: 'media',
    },
    {
      name: 'isChapterEntry',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        description:
          'Стартовые сцены главы для валидатора графа и runtime (вход в главу).',
      },
    },
    {
      name: 'isEnding',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        description:
          'Финал ветки: при входе runtime/предпросмотр показывают эпилог и завершают прохождение. Сцена остаётся в главе, на канвасе рядом с остальными.',
      },
    },
    {
      name: 'epilogue',
      type: 'textarea',
      admin: {
        description: 'Текст при завершении (если включено «Финал сцены»). Заголовок — поле title.',
        condition: (_, siblingData) => Boolean(siblingData?.isEnding),
      },
    },
    {
      name: 'editorPosition',
      type: 'group',
      admin: { description: 'Только для graph editor UI; runtime может игнорировать.' },
      fields: [
        { name: 'x', type: 'number' },
        { name: 'y', type: 'number' },
      ],
    },
    {
      name: 'entryConditionGroup',
      type: 'relationship',
      relationTo: 'condition-groups',
      admin: {
        description: 'Условия входа в сцену (видимость на графе / доступность в runtime).',
      },
    },
    {
      name: 'onEnterEffects',
      type: 'relationship',
      relationTo: 'effects',
      hasMany: true,
      admin: { description: 'Эффекты при входе в сцену.' },
    },
  ],
}
