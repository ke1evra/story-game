import type { Access } from 'payload'

/** Базовый доступ для авторских коллекций; ужесточайте под прод (роли из users). */
export const authenticated: Access = ({ req: { user } }) => Boolean(user)

export const authenticatedCreateUpdateDelete: {
  create: Access
  update: Access
  delete: Access
} = {
  create: authenticated,
  update: authenticated,
  delete: authenticated,
}
