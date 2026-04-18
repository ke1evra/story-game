import type { GlobalConfig } from 'payload'

import { authenticated } from '../access/isAuthenticated'

export const PlatformSettings: GlobalConfig = {
  slug: 'platform-settings',
  label: 'Платформа',
  admin: {
    group: 'Settings',
  },
  access: {
    read: () => true,
    update: authenticated,
  },
  fields: [
    {
      name: 'maintenanceMode',
      type: 'checkbox',
      defaultValue: false,
    },
    {
      name: 'announcement',
      type: 'textarea',
      admin: { description: 'Опционально для runtime (баннер в приложении).' },
    },
    {
      name: 'minClientBuild',
      type: 'text',
      admin: { description: 'Семантическая метка совместимости API для мобильного/web клиента.' },
    },
  ],
}
