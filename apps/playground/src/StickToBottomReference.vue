<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'

import { GhostScrollArea as GhostScrollAreaThemed } from '@ghostvue/themes'
import { GhostScrollArea, type GhostScrollAreaExposed } from '@ghostvue/vue'

/*
 * GhostScrollArea stickToBottom fixtures for the browser tests
 * (docs/components/scroll-area-spec.md, "Test plan"). `text` is a log with no
 * tabbable content, so its root is the tab stop. `controls` has buttons in
 * its entries and a nested scrollable code block. Streams append a line every
 * 50ms; `window.__ghostStickToBottom` drives them from e2e.
 */

type LogId = 'text' | 'controls'

const textLines = ref<string[]>(
  Array.from({ length: 30 }, (_, index) => `Build step ${String(index + 1)}`),
)
const controlLines = ref<string[]>(
  Array.from({ length: 12 }, (_, index) => `Entry ${String(index + 1)}`),
)
const textStuck = ref(true)
const controlsStuck = ref(true)
const clicks = ref<Record<string, number>>({})
const smoothBehavior = ref(false)

const textLog = useTemplateRef<GhostScrollAreaExposed>('textLog')
const controlsLog = useTemplateRef<GhostScrollAreaExposed>('controlsLog')
const nested = useTemplateRef<HTMLElement>('nested')

const streams = new Map<LogId, ReturnType<typeof setInterval>>()

function append(id: LogId, count = 1): void {
  const lines = id === 'text' ? textLines : controlLines
  for (let index = 0; index < count; index += 1) {
    lines.value.push(
      `${id === 'text' ? 'Build step' : 'Entry'} ${String(lines.value.length + 1)}`,
    )
  }
}

function start(id: LogId): void {
  if (streams.has(id)) return
  streams.set(
    id,
    setInterval(() => {
      append(id)
    }, 50),
  )
}

function stop(id: LogId): void {
  clearInterval(streams.get(id))
  streams.delete(id)
}

function scrollToBottom(id: LogId, smooth = false): void {
  const area = id === 'text' ? textLog.value : controlsLog.value
  area?.scrollToBottom(smooth ? { behavior: 'smooth' } : undefined)
}

function press(label: string): void {
  clicks.value = { ...clicks.value, [label]: (clicks.value[label] ?? 0) + 1 }
}

const api = {
  start,
  stop,
  append,
  scrollToBottom,
  setSmoothBehavior: (value: boolean) => {
    smoothBehavior.value = value
  },
}

declare global {
  interface Window {
    __ghostStickToBottom?: typeof api
  }
}

onMounted(() => {
  window.__ghostStickToBottom = api
  // Start the nested block at its own bottom so a wheel up scrolls it, not
  // the log (ST5 item 3).
  if (nested.value) nested.value.scrollTop = nested.value.scrollHeight
})

onBeforeUnmount(() => {
  for (const id of [...streams.keys()]) stop(id)
  delete window.__ghostStickToBottom
})
</script>

<template>
  <section
    aria-labelledby="stick-to-bottom-heading"
    data-testid="stick-to-bottom-playground"
    class="stick-reference"
  >
    <h2 id="stick-to-bottom-heading">Stick-to-bottom logs</h2>

    <div class="ghost-theme stick-reference__grid">
      <div>
        <GhostScrollAreaThemed
          ref="textLog"
          v-model:stuck="textStuck"
          stick-to-bottom
          label="Streaming build log"
          data-testid="stick-text-log"
          class="stick-reference__log"
          :style="smoothBehavior ? { scrollBehavior: 'smooth' } : undefined"
        >
          <ol class="stick-reference__lines" role="list">
            <li v-for="(line, index) in textLines" :key="index">{{ line }}</li>
          </ol>
        </GhostScrollAreaThemed>
        <p>
          Following:
          <output data-testid="stick-text-state">{{ textStuck }}</output>
        </p>
        <button type="button" @click="start('text')">Start text stream</button>
        <button type="button" @click="stop('text')">Stop text stream</button>
        <button
          v-if="!textStuck"
          type="button"
          data-testid="stick-text-jump"
          @click="textStuck = true"
        >
          Jump to latest
        </button>
      </div>

      <div>
        <button type="button" data-testid="stick-before-controls">
          Before log
        </button>
        <GhostScrollArea
          ref="controlsLog"
          v-model:stuck="controlsStuck"
          stick-to-bottom
          data-testid="stick-controls-log"
          class="stick-reference__log"
        >
          <ol class="stick-reference__lines" role="list">
            <li v-for="(line, index) in controlLines" :key="index">
              {{ line }}
              <button
                v-if="index % 4 === 3"
                type="button"
                :data-testid="`stick-copy-${String(index + 1)}`"
                @click="press(line)"
              >
                Copy {{ line }}
              </button>
              <span
                v-if="index % 4 === 3"
                :data-testid="`stick-clicks-${String(index + 1)}`"
                >{{ clicks[line] ?? 0 }}</span
              >
            </li>
            <li>
              <pre
                ref="nested"
                tabindex="0"
                role="region"
                aria-label="Stack trace"
                data-testid="stick-nested"
                class="stick-reference__nested"
                >{{
                  Array.from(
                    { length: 40 },
                    (_, index) => `  at frame ${String(index + 1)}`,
                  ).join('\n')
                }}</pre>
            </li>
          </ol>
        </GhostScrollArea>
        <p>
          Following:
          <output data-testid="stick-controls-state">{{
            controlsStuck
          }}</output>
        </p>
        <button type="button" data-testid="stick-after-controls">
          After log
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.stick-reference__grid {
  display: grid;
  gap: 1rem;
  grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
  padding: 0.5rem;
}

.stick-reference__log {
  block-size: 10rem;
  border: 1px solid currentColor;
}

.stick-reference__lines {
  margin: 0;
  padding: 0.25rem 0.5rem;
  list-style: none;
}

.stick-reference__nested {
  block-size: 4rem;
  margin: 0;
  overflow: auto;
}
</style>
