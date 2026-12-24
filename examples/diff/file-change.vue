<script setup lang="ts">
import { ref } from 'vue'

import { GhostButton, GhostDiff } from '@ghostvue/themes'

/*
 * A proposed fix to one file. The app passes the file before and after; the
 * diff shows each change with three unchanged lines around it and counts what
 * it skips. A new file passes an empty `before`, a deleted file an empty
 * `after`.
 */
const before = `import { createHash } from 'node:crypto'

export interface Session {
  id: string
  userId: string
  expiresAt: number
}

const TTL = 60 * 60 * 24 * 30

export function createSession(userId: string): Session {
  const id = createHash('sha1').update(userId).digest('hex')
  return { id, userId, expiresAt: Date.now() + TTL * 1000 }
}

export function isExpired(session: Session): boolean {
  return session.expiresAt < Date.now()
}

export function cookieFor(session: Session): string {
  return [
    \`sid=\${session.id}\`,
    'Path=/',
    'HttpOnly',
    \`Expires=\${new Date(session.expiresAt).toUTCString()}\`,
  ].join('; ')
}
`

const after = before
  .replace('{ createHash }', '{ randomBytes }')
  .replace(
    "createHash('sha1').update(userId).digest('hex')",
    "randomBytes(32).toString('hex')",
  )
  .replace(
    "    'HttpOnly',\n",
    "    'HttpOnly',\n    'Secure',\n    'SameSite=Lax',\n",
  )

const accepted = ref(false)
</script>

<template>
  <GhostDiff :before="before" :after="after" title="src/session.ts">
    <template #actions>
      <GhostButton
        size="sm"
        variant="secondary"
        :aria-pressed="accepted"
        @click="accepted = !accepted"
      >
        {{ accepted ? 'Accepted' : 'Accept' }}
      </GhostButton>
    </template>
  </GhostDiff>
</template>
