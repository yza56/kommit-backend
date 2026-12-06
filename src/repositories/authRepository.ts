import { betterAuth } from 'better-auth'
import { prismaAdapter } from 'better-auth/adapters/prisma'
import { fromNodeHeaders } from 'better-auth/node'
import type { IncomingHttpHeaders } from 'node:http'

import { config } from '@/config/index.js'
import { prisma } from '@/repositories/prisma.js'
import { PASSWORD_MIN_LENGTH } from '@/services/auth/authValidation/authValidation.js'
import type { Session } from '@/types/apiContract.js'

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: 'postgresql' }),
  secret: config.betterAuthSecret,
  baseURL: config.betterAuthUrl,
  trustedOrigins: config.allowedOrigins,
  // Vérifié dans better-auth 1.7.10 : le cookie sort en SameSite=Lax par défaut, et Secure
  // seulement si baseURL est en https. Un front sur un autre domaine exige None + Secure,
  // mais None sans Secure est refusé par les navigateurs : donc seulement en https.
  advanced: config.betterAuthUrl.startsWith('https://')
    ? { defaultCookieAttributes: { sameSite: 'none', secure: true } }
    : {},
  emailAndPassword: {
    enabled: true,
    minPasswordLength: PASSWORD_MIN_LENGTH,
  },
})

export const readSession = async (headers: IncomingHttpHeaders): Promise<Session> => {
  const session = await auth.api.getSession({ headers: fromNodeHeaders(headers) })

  if (!session) return null

  const { id, name, email } = session.user
  return { user: { id, name, email } }
}
