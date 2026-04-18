import type { CollectionConfig } from 'payload'

import { authenticated, authenticatedCreateUpdateDelete } from '../access/isAuthenticated'
import { validateDialogueNodeContent } from './hooks/validateDialogueNodeContent'

export const DialogueNodes: CollectionConfig = {
  slug: 'dialogue-nodes',
  admin: {
    useAsTitle: 'title',
    group: 'Narrative',
    defaultColumns: ['title', 'scene', 'order'],
  },
  versions: { drafts: true },
  access: {
    read: () => true,
    ...authenticatedCreateUpdateDelete,
  },
  hooks: {
    beforeChange: [validateDialogueNodeContent],
  },
  fields: [
    {
      name: 'scene',
      type: 'relationship',
      relationTo: 'scenes',
      required: true,
      index: true,
    },
    {
      name: 'order',
      type: 'number',
      required: true,
      defaultValue: 0,
    },
    {
      name: 'graphAnchor',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        description:
          'Служебный узел для веток, созданных с графа. Редактор ищет один такой узел на сцену и добавляет в него Choice.',
      },
    },
    {
      name: 'title',
      type: 'text',
      admin: { description: 'Внутренний заголовок узла (для админки / редактора).' },
    },
    {
      name: 'lineId',
      type: 'text',
      admin: { description: 'Стабильный id строки для локализации (опционально).' },
    },
    {
      name: 'replies',
      type: 'array',
      admin: {
        description:
          'Несколько реплик подряд в одном узле. Если массив пуст — используется одно поле «body» ниже.',
      },
      labels: { singular: 'Реплика', plural: 'Реплики' },
      fields: [
        {
          name: 'order',
          type: 'number',
          defaultValue: 0,
          admin: { description: 'Порядок внутри узла (меньше — раньше).' },
        },
        {
          name: 'lineId',
          type: 'text',
          admin: { description: 'Стабильный id для локализации (опционально).' },
        },
        {
          name: 'speaker',
          type: 'relationship',
          relationTo: 'characters',
        },
        {
          name: 'body',
          type: 'textarea',
          required: true,
        },
      ],
    },
    {
      name: 'body',
      type: 'textarea',
      required: false,
      admin: {
        description:
          'Один блок текста, если не используете массив «replies». Если replies заданы, body можно оставить пустым.',
      },
    },
    {
      name: 'speaker',
      type: 'relationship',
      relationTo: 'characters',
    },
    /**
     * Линейное продолжение без ветвления выбором (явная ссылка на следующий узел).
     * Ветки через Choice → Transition.
     */
    {
      name: 'nextLinearNode',
      type: 'relationship',
      relationTo: 'dialogue-nodes',
      admin: {
        description:
          'Следующий узел диалога; не используйте вместо Choice там, где нужен выбор игрока.',
      },
    },
    {
      name: 'linearContinueLabel',
      type: 'text',
      required: false,
      admin: {
        description:
          'Текст кнопки перехода к следующему узлу по линии (без ветвления выбором). Пусто — «Далее».',
      },
    },
  ],
}
