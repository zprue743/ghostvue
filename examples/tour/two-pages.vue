<script setup lang="ts">
import { GhostButton, GhostSkeleton, GhostTour } from '@ghostvue/themes'
import { shallowRef, watch } from 'vue'

type Page = 'Team' | 'Billing'

const page = shallowRef<Page>('Team')
const loading = shallowRef(false)
const open = shallowRef(false)
const step = shallowRef('invite')

const steps: readonly {
  value: string
  title: string
  description: string
  target: string
  page: Page
}[] = [
  {
    value: 'invite',
    title: 'Invite your team',
    description: 'The Invite button on the Team page sends a link by email.',
    target: '#tour-invite',
    page: 'Team',
  },
  {
    value: 'plan',
    title: 'Pick a plan',
    description:
      'The Change plan button on the Billing page compares the plans side by side.',
    target: '#tour-plan',
    page: 'Billing',
  },
]

// Stands in for `router.push()`. The tour waits for the target in the middle of
// the screen, and moves next to it when the page is there.
async function go(next: Page): Promise<void> {
  if (next === page.value) return
  page.value = next
  loading.value = true
  await new Promise((resolve) => setTimeout(resolve, 800))
  loading.value = false
}

watch([open, step], () => {
  const current = steps.find(({ value }) => value === step.value)
  if (open.value && current) void go(current.page)
})

function start(): void {
  step.value = 'invite'
  open.value = true
}
</script>

<template>
  <div class="two-pages">
    <nav class="two-pages__nav" aria-label="Settings">
      <GhostButton
        v-for="name in ['Team', 'Billing'] as const"
        :key="name"
        :variant="page === name ? 'outline' : 'ghost'"
        :aria-current="page === name ? 'page' : undefined"
        @click="go(name)"
      >
        {{ name }}
      </GhostButton>
    </nav>
    <section class="two-pages__page" :aria-label="page">
      <GhostSkeleton v-if="loading" class="two-pages__loading" />
      <template v-else-if="page === 'Team'">
        <p>Three people are in this workspace.</p>
        <GhostButton id="tour-invite" variant="outline">Invite</GhostButton>
      </template>
      <template v-else>
        <p>This workspace is on the Free plan.</p>
        <GhostButton id="tour-plan" variant="outline">Change plan</GhostButton>
      </template>
    </section>
    <GhostButton @click="start">Show me around</GhostButton>

    <GhostTour v-model="step" v-model:open="open" :steps="steps" />
  </div>
</template>

<style scoped>
.two-pages {
  display: grid;
  gap: var(--ghost-space-gap-md);
  inline-size: 100%;
  justify-items: start;
  max-inline-size: 28rem;
}

.two-pages__nav {
  display: flex;
  gap: var(--ghost-space-gap-sm);
}

.two-pages__page {
  align-content: start;
  border: var(--ghost-border-hairline-width) solid var(--ghost-border-default);
  border-radius: var(--ghost-radius-lg);
  box-sizing: border-box;
  display: grid;
  gap: var(--ghost-space-gap-md);
  inline-size: 100%;
  justify-items: start;
  min-block-size: 9rem;
  padding: var(--ghost-space-inset-md);
}

.two-pages__page > p {
  margin: 0;
}

.two-pages__loading {
  block-size: 4rem;
  inline-size: 100%;
}
</style>
