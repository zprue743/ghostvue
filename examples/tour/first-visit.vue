<script setup lang="ts">
import { GhostButton, GhostInput, GhostTour } from '@ghostvue/themes'
import { onMounted, shallowRef } from 'vue'

const STORAGE_KEY = 'harbor-tour-seen'

const open = shallowRef(false)
const step = shallowRef('welcome')
const seen = shallowRef(false)

const steps = [
  {
    value: 'welcome',
    title: 'Welcome to Harbor',
    description: 'A short look at where things are. It takes half a minute.',
  },
  {
    value: 'search',
    title: 'Search',
    description:
      'The search field above the list finds projects by name, and by the people in them.',
    target: '#harbor-search',
  },
  {
    value: 'create',
    title: 'New project',
    description:
      'The New project button next to it starts one from a template, or empty.',
    target: '#harbor-create',
  },
]

// The browser is enough for a demo. An app that knows its users stores this with
// their account. To greet new users, set `open` here when nothing is stored.
onMounted(() => {
  seen.value = localStorage.getItem(STORAGE_KEY) !== null
})

function markSeen(): void {
  seen.value = true
  localStorage.setItem(STORAGE_KEY, 'yes')
}

function start(): void {
  step.value = 'welcome'
  open.value = true
}
</script>

<template>
  <section class="harbor" aria-labelledby="harbor-title">
    <header class="harbor__header">
      <p id="harbor-title" class="harbor__title">Projects</p>
      <GhostButton variant="ghost" @click="start">
        {{ seen ? 'Take the tour again' : 'Take the tour' }}
      </GhostButton>
    </header>
    <div class="harbor__tools">
      <GhostInput
        id="harbor-search"
        aria-label="Search projects"
        placeholder="Search projects"
        type="search"
      />
      <GhostButton id="harbor-create">New project</GhostButton>
    </div>
    <ul class="harbor__list">
      <li>Website relaunch</li>
      <li>Spring catalog</li>
      <li>Office move</li>
    </ul>

    <GhostTour
      v-model="step"
      v-model:open="open"
      :steps="steps"
      @finish="markSeen"
      @dismiss="markSeen"
    />
  </section>
</template>

<style scoped>
.harbor {
  display: grid;
  gap: var(--ghost-space-gap-md);
  inline-size: 100%;
  max-inline-size: 34rem;
}

.harbor__header {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
  justify-content: space-between;
}

.harbor__tools {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  grid-template-columns: minmax(0, 1fr) auto;
}

.harbor__title {
  font-size: var(--ghost-type-size-lg);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
}

.harbor__list {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  list-style: none;
  margin: 0;
  padding: 0;
}

.harbor__list > li {
  border: var(--ghost-border-hairline-width) solid var(--ghost-border-default);
  border-radius: var(--ghost-radius-md);
  margin: 0;
  padding: var(--ghost-space-inset-sm);
}
</style>
