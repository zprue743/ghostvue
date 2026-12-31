<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import {
  GhostCard,
  GhostInput,
  GhostTree,
  GhostTreeGroup,
  GhostTreeItem,
  GhostTreeTrigger,
} from '@ghostvue/themes'

interface Page {
  value: string
  label: string
  children?: Page[]
}

const pages: Page[] = [
  {
    value: 'account',
    label: 'Account',
    children: [
      {
        value: 'account/security',
        label: 'Security',
        children: [
          { value: 'account/security/passkeys', label: 'Passkeys' },
          { value: 'account/security/sessions', label: 'Active sessions' },
        ],
      },
      { value: 'account/profile', label: 'Profile' },
    ],
  },
  {
    value: 'workspace',
    label: 'Workspace',
    children: [
      {
        value: 'workspace/access',
        label: 'Access',
        children: [
          { value: 'workspace/access/roles', label: 'Roles' },
          { value: 'workspace/access/keys', label: 'API keys' },
        ],
      },
      { value: 'workspace/billing', label: 'Billing' },
    ],
  },
]

const query = ref('')
const needle = computed(() => query.value.trim().toLowerCase())
const selected = ref('account/profile')

function matches(page: Page): boolean {
  return page.label.toLowerCase().includes(needle.value)
}

/** The matching pages and the ones above them. */
function onlyMatches(list: Page[]): Page[] {
  return list.flatMap(({ children, ...page }) => {
    const below = onlyMatches(children ?? [])
    if (below.length > 0) {
      return [{ ...page, children: below }]
    }
    return matches(page) ? [page] : []
  })
}

function flat(list: Page[]): Page[] {
  return list.flatMap((page) => [page, ...flat(page.children ?? [])])
}

const visible = computed(() => (needle.value ? onlyMatches(pages) : pages))
const count = computed(() => flat(visible.value).filter(matches).length)

// Two lists. A query opens and closes only the second one, so clearing it
// brings back the branches as they were.
const expanded = ref(['account'])
const expandedMatches = ref<string[]>([])
watch(needle, () => {
  expandedMatches.value = flat(visible.value)
    .filter(({ children }) => children)
    .map(({ value }) => value)
})
const open = computed({
  get: () => (needle.value ? expandedMatches.value : expanded.value),
  set: (values) => {
    if (needle.value) {
      expandedMatches.value = values
    } else {
      expanded.value = values
    }
  },
})

const status = computed(() => {
  if (!needle.value) {
    return ''
  }
  return count.value === 1
    ? '1 page found'
    : `${String(count.value)} pages found`
})
</script>

<template>
  <GhostCard class="settings-pages">
    <template #header>
      <label class="settings-pages__field">
        <span>Find a setting</span>
        <GhostInput v-model="query" type="search" block />
      </label>
    </template>

    <GhostTree
      v-if="visible.length > 0"
      v-model="selected"
      v-model:expanded="open"
      aria-label="Settings"
    >
      <GhostTreeItem
        v-for="area in visible"
        :key="area.value"
        v-slot="{ expanded: areaOpen }"
        :value="area.value"
      >
        <GhostTreeTrigger>
          <span
            class="settings-pages__mark"
            aria-hidden="true"
            :data-open="area.children ? areaOpen : undefined"
          ></span>
          {{ area.label }}
        </GhostTreeTrigger>
        <GhostTreeGroup v-if="area.children">
          <GhostTreeItem
            v-for="topic in area.children"
            :key="topic.value"
            v-slot="{ expanded: topicOpen }"
            :value="topic.value"
          >
            <GhostTreeTrigger>
              <span
                class="settings-pages__mark"
                aria-hidden="true"
                :data-open="topic.children ? topicOpen : undefined"
              ></span>
              {{ topic.label }}
            </GhostTreeTrigger>
            <GhostTreeGroup v-if="topic.children">
              <GhostTreeItem
                v-for="page in topic.children"
                :key="page.value"
                :value="page.value"
              >
                <GhostTreeTrigger>
                  <span class="settings-pages__mark" aria-hidden="true"></span>
                  {{ page.label }}
                </GhostTreeTrigger>
              </GhostTreeItem>
            </GhostTreeGroup>
          </GhostTreeItem>
        </GhostTreeGroup>
      </GhostTreeItem>
    </GhostTree>

    <template #footer>
      <p class="settings-pages__status" role="status">{{ status }}</p>
    </template>
  </GhostCard>
</template>

<style scoped>
.settings-pages {
  inline-size: 100%;
  max-inline-size: 22rem;
}

.settings-pages__mark {
  block-size: var(--ghost-action-icon-size);
  flex: none;
  inline-size: var(--ghost-action-icon-size);
}

/* The chevron of the themed selects, turned to the inline end while closed. */
.settings-pages__mark[data-open] {
  background: currentcolor;
  clip-path: polygon(50% 78%, 12% 39%, 21% 30%, 50% 59%, 79% 30%, 88% 39%);
  /* Forced colors replace backgrounds, and this one is the mark. */
  forced-color-adjust: none;
  rotate: -90deg;
}

[data-dir='rtl'] .settings-pages__mark[data-open='false'] {
  rotate: 90deg;
}

.settings-pages__mark[data-open='true'] {
  rotate: 0deg;
}

.settings-pages__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-xs);
  margin: 0;
  /* Keeps its line while empty, so the card does not jump. */
  min-block-size: 1lh;
}

.settings-pages__field {
  display: grid;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-gap-xs);
}
</style>
