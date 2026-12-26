<script setup lang="ts">
import { computed, ref } from 'vue'

import {
  GhostButton,
  GhostTabs,
  GhostTabsContent,
  GhostTabsList,
  GhostTabsTrigger,
} from '@ghostvue/themes'

type Query = Record<string, string>

/*
 * A small address and history of its own, so that this example leaves the
 * page's alone. In an app they come from Vue Router:
 *
 *   const route = useRoute()
 *   const router = useRouter()
 */
const entries = ref<Query[]>([{ month: 'june' }])
const position = ref(0)
const route = {
  get query(): Query {
    return entries.value[position.value] ?? {}
  },
}
const router = {
  push({ query }: { query: Query }): void {
    entries.value = [...entries.value.slice(0, position.value + 1), query]
    position.value += 1
  },
  back(): void {
    position.value = Math.max(position.value - 1, 0)
  },
  forward(): void {
    position.value = Math.min(position.value + 1, entries.value.length - 1)
  },
}

const tabs = [
  { value: 'overview', label: 'Overview', text: 'Revenue grew in June.' },
  { value: 'usage', label: 'Usage', text: '18.4 GB of storage in June.' },
  { value: 'invoices', label: 'Invoices', text: 'Three invoices in June.' },
  { value: 'audit', label: 'Audit log', text: '', disabled: true },
]

/** The value, if it names a tab that can be opened. */
function known(value: string | undefined): string | undefined {
  return tabs.find((tab) => tab.value === value && !tab.disabled)?.value
}

// The address is the only state. An old link opens the default tab.
const tab = computed({
  get: (): string => known(route.query['tab']) ?? 'overview',
  set: (value: string) => {
    router.push({ query: { ...route.query, tab: value } })
  },
})

const address = computed(
  () => `/reports?${new URLSearchParams(route.query).toString()}`,
)

/** Looks disabled at either end of the history, and keeps focus there. */
const disabledIf = (isAtEnd: boolean) =>
  isAtEnd ? { 'aria-disabled': 'true' as const, 'data-state': 'disabled' } : {}
</script>

<template>
  <div class="address">
    <div class="address__bar">
      <GhostButton
        size="sm"
        variant="outline"
        v-bind="disabledIf(position === 0)"
        @click="router.back()"
      >
        Back
      </GhostButton>
      <GhostButton
        size="sm"
        variant="outline"
        v-bind="disabledIf(position === entries.length - 1)"
        @click="router.forward()"
      >
        Forward
      </GhostButton>
      <code class="address__url">{{ address }}</code>
    </div>

    <!-- Manual, so arrow keys pass tabs without opening them. -->
    <GhostTabs v-model="tab" activation-mode="manual">
      <GhostTabsList aria-label="Report">
        <GhostTabsTrigger
          v-for="{ value, label, disabled } in tabs"
          :key="value"
          :value="value"
          :disabled="disabled ?? false"
        >
          {{ label }}
        </GhostTabsTrigger>
      </GhostTabsList>
      <GhostTabsContent
        v-for="{ value, text } in tabs"
        :key="value"
        :value="value"
        lazy
      >
        {{ text }}
      </GhostTabsContent>
    </GhostTabs>

    <div class="address__links">
      <GhostButton
        size="sm"
        variant="ghost"
        @click="router.push({ query: { month: 'june', tab: 'exports' } })"
      >
        Open a link to a removed tab
      </GhostButton>
      <GhostButton
        size="sm"
        variant="ghost"
        @click="router.push({ query: { month: 'june', tab: 'audit' } })"
      >
        Open a link to a disabled tab
      </GhostButton>
    </div>
  </div>
</template>

<style scoped>
.address {
  display: grid;
  gap: var(--ghost-space-stack-sm);
  grid-template-columns: minmax(0, 1fr);
  max-inline-size: 36rem;
}

.address__bar,
.address__links {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-xs);
}

.address__url {
  background-color: var(--ghost-surface-muted-bg);
  border-radius: var(--ghost-radius-sm);
  color: var(--ghost-text-default);
  flex: 1 1 12rem;
  font-size: var(--ghost-type-size-sm);
  overflow-wrap: anywhere;
  padding: var(--ghost-space-gap-xs) var(--ghost-space-gap-md);
}
</style>
