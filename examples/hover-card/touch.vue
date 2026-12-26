<script setup lang="ts">
import {
  GhostButton,
  GhostCard,
  GhostHoverCard,
  GhostHoverCardContent,
  GhostHoverCardTrigger,
  GhostPopover,
  GhostPopoverContent,
  GhostPopoverTrigger,
} from '@ghostvue/themes'

interface Reviewer {
  id: string
  name: string
  /** Needed to use the list, so it is on the page and not only in the card. */
  status: string
  details: readonly { term: string; value: string }[]
}

const reviewers: readonly Reviewer[] = [
  {
    id: 'priya',
    name: 'Priya Patel',
    status: 'Approved',
    details: [
      { term: 'Role', value: 'Design systems lead' },
      { term: 'Hours', value: '9:00 to 17:00, London' },
      { term: 'Open reviews', value: '2' },
    ],
  },
  {
    id: 'marcus',
    name: 'Marcus Chen',
    status: 'Waiting',
    details: [
      { term: 'Role', value: 'Accessibility engineer' },
      { term: 'Hours', value: '8:00 to 16:00, Toronto' },
      { term: 'Open reviews', value: '5' },
    ],
  },
]
</script>

<template>
  <GhostCard class="reviewers">
    <ul class="reviewers__list">
      <li v-for="person in reviewers" :key="person.id" class="reviewers__row">
        <!-- A mouse or keyboard previews the link. Touch has the Details button. -->
        <GhostHoverCard :open-delay="150" :close-delay="120">
          <GhostHoverCardTrigger
            as="a"
            :href="`#${person.id}`"
            class="reviewers__link"
          >
            {{ person.name }}
          </GhostHoverCardTrigger>
          <GhostHoverCardContent placement="bottom-start" :offset="8">
            <dl class="reviewer-details">
              <template v-for="item in person.details" :key="item.term">
                <dt>{{ item.term }}</dt>
                <dd>{{ item.value }}</dd>
              </template>
            </dl>
          </GhostHoverCardContent>
        </GhostHoverCard>

        <span class="reviewers__status">{{ person.status }}</span>

        <!-- The same details on a click or tap, on every kind of screen. -->
        <GhostPopover>
          <GhostPopoverTrigger
            :as="GhostButton"
            variant="ghost"
            :aria-label="`Details for ${person.name}`"
          >
            Details
          </GhostPopoverTrigger>
          <GhostPopoverContent placement="bottom-end" :offset="8">
            <dl class="reviewer-details">
              <template v-for="item in person.details" :key="item.term">
                <dt>{{ item.term }}</dt>
                <dd>{{ item.value }}</dd>
              </template>
            </dl>
          </GhostPopoverContent>
        </GhostPopover>
      </li>
    </ul>
  </GhostCard>
</template>

<style scoped>
.reviewers {
  inline-size: 100%;
  max-inline-size: 28rem;
}

.reviewers__list {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  list-style: none;
  margin: 0;
  padding: 0;
}

.reviewers__row {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
  margin: 0;
}

.reviewers__link {
  border-radius: var(--ghost-radius-sm);
  color: var(--ghost-text-primary);
  font-size: var(--ghost-type-size-sm);
  font-weight: var(--ghost-type-weight-medium);
  /* The rest of the row stays at its end, also when it wraps. */
  margin-inline-end: auto;
}

.reviewers__link:focus-visible {
  outline: var(--ghost-focus-ring-width) solid var(--ghost-focus-ring-color);
  outline-offset: var(--ghost-focus-ring-offset);
}

.reviewers__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
}

.reviewer-details {
  display: grid;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-gap-xs) var(--ghost-space-gap-sm);
  grid-template-columns: auto minmax(0, 1fr);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
}

.reviewer-details dt {
  color: var(--ghost-text-muted);
}

.reviewer-details dd {
  color: var(--ghost-surface-fg);
  margin: 0;
}
</style>
