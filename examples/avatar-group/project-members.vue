<script setup lang="ts">
import { shallowRef } from 'vue'

import { GhostAvatarGroup, GhostButton } from '@ghostvue/themes'

interface Member {
  id: string
  name: string
  src?: string
}

// An inline portrait keeps the sample self-contained. In an app this is the
// member's photo URL.
function portrait(background: string, figure: string): string {
  return (
    'data:image/svg+xml,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
        `<rect width="64" height="64" fill="${background}"/>` +
        `<circle cx="32" cy="25" r="12" fill="${figure}"/>` +
        `<path d="M10 64c2-14 11-22 22-22s20 8 22 22z" fill="${figure}"/>` +
        '</svg>',
    )
  )
}

const members = shallowRef<readonly Member[]>([
  { id: 'ada', name: 'Ada Lovelace', src: portrait('#4338ca', '#c7d2fe') },
  { id: 'grace', name: 'Grace Hopper' },
  { id: 'alan', name: 'Alan Turing', src: portrait('#0f766e', '#ccfbf1') },
  // Nothing is served at this path, so the avatar falls back to the initials.
  { id: 'mary', name: 'Mary Jackson', src: '/avatars/mary-jackson.jpg' },
  { id: 'tim', name: 'Tim Paterson' },
])

const newMember: Member = { id: 'lin', name: 'Lin Clark' }

// The order is the app's. Someone who joins first keeps the others mounted, so
// no photo loads again.
function toggleNewMember(): void {
  members.value = members.value.includes(newMember)
    ? members.value.filter((member) => member !== newMember)
    : [newMember, ...members.value]
}
</script>

<template>
  <section class="project">
    <h2 id="avatar-group-project" class="project__title">Project members</h2>
    <GhostAvatarGroup
      :items="members"
      :max="4"
      aria-labelledby="avatar-group-project"
    />
    <GhostButton
      size="sm"
      variant="outline"
      tone="neutral"
      @click="toggleNewMember"
    >
      {{ members.includes(newMember) ? 'Remove Lin' : 'Add Lin' }}
    </GhostButton>
  </section>
</template>

<style scoped>
.project {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-md);
}

.project__title {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-md);
  font-weight: var(--ghost-type-weight-semibold);
  margin: 0;
}
</style>
