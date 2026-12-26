<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useTemplateRef } from 'vue'

import {
  GhostButton,
  GhostScrollArea,
  type GhostScrollAreaExposed,
} from '@ghostvue/themes'

const STEPS = [
  'Resolving workspace packages',
  'Compiling design tokens',
  'Type-checking @ghostvue/vue',
  'Bundling @ghostvue/themes',
  'Rendering docs pages',
  'Checking bundle budgets',
] as const

const lines = ref<string[]>([
  '$ pnpm build',
  '> ghostvue-workspace@0.0.0 build',
  '> pnpm build:packages && pnpm --filter @ghostvue/playground build',
  'Scope: 9 of 10 workspace projects',
  'packages/vue build$ vite build',
  'packages/vue build: transforming...',
  'packages/vue build: 412 modules transformed.',
  'packages/vue build: dist/index.js  182.40 kB',
  'packages/themes build$ node scripts/compile-tokens.mjs',
  'packages/themes build: wrote 3 palettes',
])

const following = ref(true)
const unseen = ref(0)
const running = ref(false)
const output = useTemplateRef<GhostScrollAreaExposed>('output')
let timer: ReturnType<typeof setInterval> | undefined

function stop(): void {
  if (timer) clearInterval(timer)
  timer = undefined
  running.value = false
}

function runBuild(): void {
  if (running.value) return
  running.value = true
  let index = 0
  // A new line every 50ms, the way build output arrives.
  timer = setInterval(() => {
    const step = STEPS[Math.floor(index / 20)]
    if (!step) {
      lines.value.push('Build finished in 6.1s')
      if (!following.value) unseen.value += 1
      stop()
      return
    }
    lines.value.push(`${step}: chunk ${String((index % 20) + 1)} of 20`)
    if (!following.value) unseen.value += 1
    index += 1
  }, 50)
}

const jumpLabel = computed(() =>
  unseen.value > 0
    ? `Jump to latest (${String(unseen.value)} new)`
    : 'Jump to latest',
)

function jumpToLatest(event: MouseEvent): void {
  // The button goes away. After a key press, the output takes the focus.
  const button = event.currentTarget
  if (button instanceof HTMLElement && button.matches(':focus-visible')) {
    output.value?.element?.focus()
  }
  // Writing `true` returns to the bottom instantly and resumes following.
  following.value = true
  unseen.value = 0
}

onBeforeUnmount(stop)
</script>

<template>
  <div class="build-log">
    <div class="build-log__toolbar">
      <GhostButton size="sm" :loading="running" @click="runBuild">
        Run build
      </GhostButton>
      <span class="build-log__state">
        {{ following ? 'Following output' : 'Paused while you read' }}
      </span>
    </div>
    <div class="build-log__frame">
      <GhostScrollArea
        ref="output"
        v-model:stuck="following"
        stick-to-bottom
        label="Build output"
        class="build-log__output"
      >
        <!-- One direct child that grows with the content keeps following on
             the before-paint path. -->
        <ol class="build-log__lines" role="list">
          <li v-for="(line, index) in lines" :key="index">{{ line }}</li>
        </ol>
      </GhostScrollArea>
      <GhostButton
        v-if="!following"
        class="build-log__jump"
        size="sm"
        variant="soft"
        tone="neutral"
        @click="jumpToLatest"
      >
        {{ jumpLabel }}
      </GhostButton>
    </div>
  </div>
</template>

<style scoped>
.build-log {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  max-inline-size: 36rem;
}

.build-log__toolbar {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

.build-log__state {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
}

.build-log__frame {
  position: relative;
}

.build-log__output {
  background-color: var(--ghost-elevation-1-bg);
  border: var(--ghost-border-hairline-width) solid var(--ghost-border-default);
  border-radius: var(--ghost-radius-md);
  block-size: 12rem;
}

.build-log__lines {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-normal);
  list-style: none;
  margin: 0;
  padding: var(--ghost-space-inset-xs) var(--ghost-space-inset-sm);
}

.build-log__lines > li {
  margin: 0;
  overflow-wrap: anywhere;
}

.build-log__jump {
  inline-size: fit-content;
  inset-block-end: var(--ghost-space-inset-sm);
  inset-inline: 0;
  margin-inline: auto;
  position: absolute;
}
</style>
