<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue'

import {
  GhostButton,
  GhostCard,
  GhostTree,
  GhostTreeTrigger,
  GhostTreeVirtualItems,
  type GhostTreeVirtualItem,
  type GhostTreeVirtualItemsExposed,
} from '@ghostvue/themes'

interface Entry extends GhostTreeVirtualItem {
  readonly children?: readonly Entry[]
  /** Folders have none. */
  readonly size?: string
}

const words = (text: string) => text.trim().split(/\s+/)
const areas = words(`
  accounts billing calendar catalog checkout contacts dashboard documents
  inventory invoices messages notifications orders payments products reports
  search settings shipping support
`)
const kinds = words(`
  api assets components composables constants docs fixtures forms hooks icons
  layouts models pages queries routes stores styles tests types utils
`)

// 10,000 generated files stand in for a real project: 25 in each of 400 folders.
const entries = areas.map((area): Entry => ({
  value: area,
  label: area,
  children: kinds.map((kind) => ({
    value: `${area}/${kind}`,
    label: kind,
    children: Array.from({ length: 25 }, (_, index) => {
      const label = `${area}-${String(index + 1).padStart(2, '0')}.ts`
      return {
        value: `${area}/${kind}/${label}`,
        label,
        size: `${String(1 + ((index * 37) % 90))} kB`,
      }
    }),
  })),
}))

const file = ref<string>()
const folders = entries.flatMap(({ value, children }) => [
  value,
  ...(children ?? []).map((folder) => folder.value),
])
const open = ref(['accounts', 'accounts/api'])
const fileName = computed(() => file.value?.split('/').at(-1))

const list = useTemplateRef<GhostTreeVirtualItemsExposed>('list')

async function showFile(path: string) {
  const [area = '', kind = ''] = path.split('/')
  open.value = [...new Set([...open.value, area, `${area}/${kind}`])]
  // The rows of folders that were closed exist after the next update.
  await nextTick()
  list.value?.scrollToItem(path)
}
</script>

<template>
  <GhostCard class="project">
    <template #header>
      <div class="project__header">
        <h2 class="project__title">Project files</h2>
        <GhostButton
          type="button"
          variant="ghost"
          size="sm"
          @click="open = [...folders]"
        >
          Open all folders
        </GhostButton>
      </div>
    </template>

    <GhostTree
      v-model="file"
      v-model:expanded="open"
      aria-label="Project files"
      class="project__tree"
    >
      <GhostTreeVirtualItems
        ref="list"
        v-slot="{ item, expandable, expanded }"
        :items="entries"
      >
        <GhostTreeTrigger>
          <span
            class="project__mark"
            aria-hidden="true"
            :data-open="expandable ? expanded : undefined"
          ></span>
          <span class="project__name">{{ item.label }}</span>
          <span v-if="item.size" class="project__size">{{ item.size }}</span>
        </GhostTreeTrigger>
      </GhostTreeVirtualItems>
    </GhostTree>

    <template #footer>
      <div class="project__footer">
        <span role="status">{{ fileName ?? 'No file selected' }}</span>
        <GhostButton
          type="button"
          variant="ghost"
          size="sm"
          :disabled="!file"
          @click="file && showFile(file)"
        >
          Show in tree
        </GhostButton>
      </div>
    </template>
  </GhostCard>
</template>

<style scoped>
.project {
  inline-size: 100%;
  max-inline-size: 24rem;
}

.project__header {
  align-items: center;
  display: flex;
  gap: var(--ghost-space-gap-sm);
  justify-content: space-between;
}

/* Reset the docs prose heading so the card title keeps the card's type scale. */
.project__title {
  border: 0;
  color: var(--ghost-surface-fg);
  font-size: var(--ghost-type-size-md);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-tight);
  margin: 0;
  padding: 0;
}

/* The tree scrolls. Without a limited height, every row would be in the page. */
.project__tree {
  max-block-size: 20rem;
  overflow: auto;
}

.project__mark {
  block-size: var(--ghost-action-icon-size);
  flex: none;
  inline-size: var(--ghost-action-icon-size);
}

/* The chevron of the themed selects, turned to the inline end while closed. */
.project__mark[data-open] {
  background: currentcolor;
  clip-path: polygon(50% 78%, 12% 39%, 21% 30%, 50% 59%, 79% 30%, 88% 39%);
  /* Forced colors replace backgrounds, and this one is the mark. */
  forced-color-adjust: none;
  rotate: -90deg;
}

[data-dir='rtl'] .project__mark[data-open='false'] {
  rotate: 90deg;
}

.project__mark[data-open='true'] {
  rotate: 0deg;
}

.project__name {
  flex: 1;
  min-inline-size: 0;
  overflow-wrap: anywhere;
}

.project__size {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-xs);
  font-variant-numeric: tabular-nums;
}

.project__footer {
  align-items: center;
  color: var(--ghost-text-muted);
  display: flex;
  font-size: var(--ghost-type-size-xs);
  gap: var(--ghost-space-gap-sm);
  justify-content: space-between;
}
</style>
