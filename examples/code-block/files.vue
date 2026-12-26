<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'

import { GhostVisuallyHidden } from '@ghostvue/vue'
import {
  GhostButton,
  GhostCodeBlock,
  GhostTabs,
  GhostTabsContent,
  GhostTabsList,
  GhostTabsTrigger,
  type GhostTabsTriggerExposed,
} from '@ghostvue/themes'

/*
 * One tab per file, one code block per panel. The name is the file's identity:
 * it is the tab value and the `key`, so a file keeps its line numbers,
 * highlighted lines and fold when the files are sorted or closed. An index
 * would move those settings to another file.
 */
interface GuideFile {
  name: string
  language: string
  code: string
  /** The number of the first quoted line, for part of a file. */
  startLine?: number
  highlighted?: readonly number[]
  foldLines?: number
}

const guideFiles: readonly GuideFile[] = [
  {
    name: 'menu.ts',
    language: 'ts',
    highlighted: [6, 7, 8, 9],
    foldLines: 10,
    code: `export const menu = [
  {
    name: 'Flat white',
    cents: 420,
  },
  {
    name: 'Iced tea',
    cents: 350,
  },
  {
    name: 'Tea',
    cents: 300,
  },
]
`,
  },
  {
    name: 'format-price.ts',
    language: 'ts',
    startLine: 12,
    highlighted: [19],
    code: `// 420 → €4.20
const euros = new Intl.NumberFormat('en-IE', {
  style: 'currency',
  currency: 'EUR',
})

export function formatPrice(cents: number) {
  return euros.format(cents / 100)
}
`,
  },
  {
    name: 'menu.css',
    language: 'css',
    code: `.menu {
  display: grid;
  gap: 0.5rem;
}

.menu .price {
  text-align: end;
}
`,
  },
]

const openNames = ref(guideFiles.map((file) => file.name))
const active = ref('menu.ts')
const sorted = ref(false)

const files = computed(() => {
  const open = guideFiles.filter((file) => openNames.value.includes(file.name))
  return sorted.value
    ? open.sort((a, b) => a.name.localeCompare(b.name, 'en'))
    : open
})

/** The lines of a file. The line break at its end does not start another. */
function linesOf(file: GuideFile): { number: number; text: string }[] {
  const start = file.startLine ?? 1
  return file.code
    .replace(/\n$/, '')
    .split('\n')
    .map((text, index) => ({ number: start + index, text }))
}

function titleOf(file: GuideFile): string {
  if (file.startLine === undefined) return `src/${file.name}`
  const last = file.startLine + linesOf(file).length - 1
  return `src/${file.name}, lines ${String(file.startLine)} to ${String(last)}`
}

const tabs = new Map<string, GhostTabsTriggerExposed>()

function setTab(name: string, tab: unknown): void {
  if (tab) tabs.set(name, tab as GhostTabsTriggerExposed)
  else tabs.delete(name)
}

/** Close and Reopen can turn themselves off, so focus moves to the open tab. */
async function focusActiveTab(): Promise<void> {
  await nextTick()
  tabs.get(active.value)?.focus()
}

/**
 * GhostTabs leaves `modelValue` alone when the selected tab goes away, so pick
 * the file that takes its place: the next one, or the one before at the end.
 */
async function closeFile(): Promise<void> {
  const index = files.value.findIndex((file) => file.name === active.value)
  const next = files.value[index + 1] ?? files.value[index - 1]
  if (!next) return
  openNames.value = openNames.value.filter((name) => name !== active.value)
  active.value = next.name
  await focusActiveTab()
}

async function reopenFiles(): Promise<void> {
  openNames.value = guideFiles.map((file) => file.name)
  await focusActiveTab()
}
</script>

<template>
  <div class="code-files">
    <GhostTabs v-model="active">
      <GhostTabsList aria-label="Files of the menu page">
        <GhostTabsTrigger
          v-for="file in files"
          :key="file.name"
          :ref="(tab: unknown) => setTab(file.name, tab)"
          :value="file.name"
        >
          {{ file.name }}
        </GhostTabsTrigger>
      </GhostTabsList>

      <!-- The code block draws its own frame, so the panel is plain. -->
      <GhostTabsContent
        v-for="file in files"
        :key="file.name"
        :value="file.name"
        variant="plain"
      >
        <GhostCodeBlock
          :code="file.code"
          :title="titleOf(file)"
          :language="file.language"
          :fold-lines="file.foldLines"
          ><span class="code-files__lines"
            ><template v-for="(line, index) in linesOf(file)" :key="line.number"
              >{{ index > 0 ? '\n' : ''
              }}<span
                class="code-files__line"
                :class="{
                  'code-files__line--highlighted': file.highlighted?.includes(
                    line.number,
                  ),
                }"
                :data-line="line.number"
                ><GhostVisuallyHidden
                  v-if="file.highlighted?.includes(line.number)"
                  class="code-files__marker"
                  >Highlighted: </GhostVisuallyHidden
                ><span class="code-files__source">{{ line.text }}</span></span
              ></template
            ></span
          ></GhostCodeBlock
        >
      </GhostTabsContent>
    </GhostTabs>

    <div class="code-files__actions">
      <GhostButton
        size="sm"
        variant="outline"
        :aria-pressed="sorted"
        @click="sorted = !sorted"
      >
        Sort by name
      </GhostButton>
      <GhostButton
        size="sm"
        variant="outline"
        :disabled="files.length === 1"
        @click="closeFile"
      >
        Close file
      </GhostButton>
      <GhostButton
        size="sm"
        variant="outline"
        :disabled="files.length === guideFiles.length"
        @click="reopenFiles"
      >
        Reopen files
      </GhostButton>
    </div>
  </div>
</template>

<style scoped>
/*
 * `minmax(0, 1fr)` keeps the blocks as wide as the preview, so a long line
 * scrolls inside the code viewport instead of widening the page.
 */
.code-files {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
}

.code-files__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
  margin-block-start: var(--ghost-space-gap-md);
}

/* The line markup of "Line numbers and highlighted lines". */
.code-files__lines {
  display: inline-grid;
  min-inline-size: 100%;
  vertical-align: top;
}

.code-files__line {
  /* Anchors the visually hidden marker to its own line. */
  position: relative;
  border-inline-start: var(--ghost-focus-ring-width) solid transparent;
}

.code-files__line::before {
  display: inline-block;
  min-inline-size: 3ch;
  margin-inline-end: 2ch;
  color: var(--ghost-text-muted);
  content: attr(data-line);
  text-align: end;
  user-select: none;
}

.code-files__line--highlighted {
  background-color: var(--ghost-surface-muted-bg);
  border-inline-start-color: var(--ghost-border-primary);
}

.code-files__line--highlighted::before {
  color: var(--ghost-text-default);
  font-weight: var(--ghost-type-weight-bold);
}

.code-files__marker {
  user-select: none;
}

@media (forced-colors: active) {
  .code-files__line--highlighted {
    border-inline-start-color: Highlight;
  }
}
</style>
