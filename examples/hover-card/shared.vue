<script setup lang="ts">
import {
  GhostCard,
  GhostHoverCard,
  GhostHoverCardContent,
  GhostHoverCardTrigger,
} from '@ghostvue/themes'

interface Check {
  /** Also the cell's `triggerValue`, which the card looks the check up by. */
  id: string
  title: string
  result: 'Passed' | 'Failed'
  note: string
}

const failures: Record<string, string> = {
  'Color contrast': '3 labels below 4.5:1',
  'Focus order': 'Toolbar comes after the table',
}

const checks: readonly Check[] = [
  'Page title',
  'Page language',
  'Landmarks',
  'Heading levels',
  'Skip link',
  'Link names',
  'Button names',
  'Color contrast',
  'Text resize',
  'Reflow',
  'Text spacing',
  'Focus visible',
  'Focus order',
  'Keyboard access',
  'No keyboard trap',
  'Form labels',
  'Error messages',
  'Input purpose',
  'Image text',
  'Table headers',
  'Status messages',
  'Reduced motion',
  'Target size',
  'Session timeout',
].map((title) => {
  const failure = failures[title]
  return {
    id: title.toLowerCase().replaceAll(' ', '-'),
    title,
    result: failure ? 'Failed' : 'Passed',
    note: failure ?? 'No issues on 12 pages',
  }
})

const checksById = new Map(checks.map((check) => [check.id, check]))

function findCheck(id: string | undefined): Check | undefined {
  return id === undefined ? undefined : checksById.get(id)
}
</script>

<template>
  <GhostCard class="checks">
    <template #header>
      <h3 class="checks__title">Accessibility checks</h3>
      <p class="checks__summary">24 checks, 2 failed</p>
    </template>

    <!-- One root and one card for every cell. -->
    <GhostHoverCard
      v-slot="{ activeValue }"
      :open-delay="150"
      :close-delay="150"
    >
      <ol class="checks__strip">
        <li v-for="check in checks" :key="check.id" class="checks__item">
          <GhostHoverCardTrigger
            as="a"
            :href="`#${check.id}`"
            :trigger-value="check.id"
            :aria-label="`${check.title}: ${check.result}`"
            class="checks__cell"
            :class="{
              'checks__cell--failed': check.result === 'Failed',
              'checks__cell--active': check.id === activeValue,
            }"
          />
        </li>
      </ol>

      <GhostHoverCardContent v-slot="{ value }" :offset="8">
        <div v-if="findCheck(value)" class="check-details">
          <strong>{{ findCheck(value)?.title }}</strong>
          <span>{{ findCheck(value)?.note }}.</span>
          <a :href="`#${value}-history`">See past results</a>
        </div>
      </GhostHoverCardContent>
    </GhostHoverCard>
  </GhostCard>
</template>

<style scoped>
.checks {
  inline-size: 100%;
  max-inline-size: 28rem;
}

.checks__title,
.checks__summary {
  font-size: var(--ghost-type-size-sm);
  margin: 0;
}

.checks__summary {
  color: var(--ghost-text-muted);
}

.checks__strip {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  grid-template-columns: repeat(auto-fill, minmax(1.75rem, 1fr));
  list-style: none;
  margin: 0;
  padding: 0;
}

.checks__item {
  margin: 0;
}

.checks__cell {
  background: var(--ghost-status-success-bg);
  block-size: 1.75rem;
  border: 1px solid var(--ghost-status-success-fg);
  border-radius: var(--ghost-radius-sm);
  box-sizing: border-box;
  display: block;
}

/* A thick border as well as a color, so a failure does not rely on hue. */
.checks__cell--failed {
  background: var(--ghost-status-danger-bg);
  border: 0.25rem solid var(--ghost-status-danger-fg);
}

.checks__cell--active,
.checks__cell:focus-visible {
  outline: var(--ghost-focus-ring-width) solid var(--ghost-focus-ring-color);
  outline-offset: var(--ghost-focus-ring-offset);
}

.check-details {
  display: grid;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-gap-xs);
}

.check-details a {
  color: inherit;
  justify-self: start;
}
</style>
