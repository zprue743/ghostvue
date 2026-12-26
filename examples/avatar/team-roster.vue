<script setup lang="ts">
import { GhostAvatar, GhostBadge, GhostCard } from '@ghostvue/themes'

// An inline portrait keeps the sample self-contained. In an app this is the
// member's photo URL.
const adaPhoto =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
      '<rect width="64" height="64" fill="#4338ca"/>' +
      '<circle cx="32" cy="25" r="12" fill="#c7d2fe"/>' +
      '<path d="M10 64c2-14 11-22 22-22s20 8 22 22z" fill="#c7d2fe"/>' +
      '</svg>',
  )

const members = [
  {
    name: 'Ada Lovelace',
    role: 'Design Systems',
    badge: 'Owner',
    tone: 'accent',
    src: adaPhoto,
  },
  {
    name: 'Grace Hopper',
    role: 'Platform Infrastructure',
    badge: 'Maintainer',
    tone: 'neutral',
    // Nothing is served at this path, so the image fails to load and the
    // avatar keeps showing the initials.
    src: '/avatars/grace-hopper.jpg',
  },
  {
    name: 'Alan Turing',
    role: 'Accessibility QA',
    badge: 'Reviewer',
    tone: 'neutral',
    // No photo on file: an empty src shows the initials without a request.
    src: '',
  },
] as const

// The release bot below is the fourth member.
const memberCount = members.length + 1
</script>

<template>
  <div class="avatar-roster">
    <GhostCard>
      <template #header>
        <div class="avatar-roster__header">
          <span class="avatar-roster__title">Core maintainers</span>
          <GhostBadge tone="neutral" variant="outline" size="sm">
            {{ memberCount }} members
          </GhostBadge>
        </div>
      </template>

      <ul class="avatar-roster__list">
        <li
          v-for="member in members"
          :key="member.name"
          class="avatar-roster__row"
        >
          <div class="avatar-roster__person">
            <!-- The visible name beside the avatar already names the person,
                 so the whole avatar is decorative: alt="" silences the photo
                 and aria-hidden keeps fallback initials from being read
                 before the name. -->
            <GhostAvatar
              :name="member.name"
              :src="member.src"
              alt=""
              aria-hidden="true"
            />
            <div class="avatar-roster__meta">
              <span class="avatar-roster__name">{{ member.name }}</span>
              <span class="avatar-roster__role">{{ member.role }}</span>
            </div>
          </div>
          <GhostBadge :tone="member.tone" variant="soft" size="sm">
            {{ member.badge }}
          </GhostBadge>
        </li>

        <li class="avatar-roster__row">
          <div class="avatar-roster__person">
            <!-- Initials would read "RB"; a service account reads better as an
                 icon. The icon is hidden because the name follows it. -->
            <GhostAvatar name="Release bot">
              <template #fallback>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  width="18"
                  height="18"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <rect x="4" y="8" width="16" height="12" rx="3" />
                  <path d="M12 4v4M9 13h.01M15 13h.01M9 17h6" />
                </svg>
              </template>
            </GhostAvatar>
            <div class="avatar-roster__meta">
              <span class="avatar-roster__name">Release bot</span>
              <span class="avatar-roster__role">Publishes tagged builds</span>
            </div>
          </div>
          <GhostBadge tone="neutral" variant="outline" size="sm">
            Automation
          </GhostBadge>
        </li>
      </ul>
    </GhostCard>
  </div>
</template>

<style scoped>
.avatar-roster {
  container: avatar-roster / inline-size;
  display: grid;
}

.avatar-roster__header {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
  justify-content: space-between;
}

.avatar-roster__title {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-md);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-snug);
}

.avatar-roster__list {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  list-style: none;
  margin: 0;
  padding: 0;
}

.avatar-roster__row {
  align-items: start;
  display: grid;
  gap: var(--ghost-space-gap-sm);
  /* Keep the role badge at its own width when it stacks under the name. */
  justify-items: start;
}

.avatar-roster__person {
  align-items: center;
  display: flex;
  gap: var(--ghost-space-gap-sm);
  min-inline-size: 0;
}

.avatar-roster__meta {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  min-inline-size: 0;
}

.avatar-roster__name {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-sm);
  font-weight: var(--ghost-type-weight-medium);
  line-height: var(--ghost-type-line-snug);
}

.avatar-roster__role {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-xs);
  line-height: var(--ghost-type-line-normal);
}

@container avatar-roster (min-width: 24rem) {
  .avatar-roster__row {
    align-items: center;
    grid-template-columns: minmax(0, 1fr) auto;
  }
}
</style>
