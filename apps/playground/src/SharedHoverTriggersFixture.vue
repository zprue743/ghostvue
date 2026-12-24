<script setup lang="ts">
/**
 * Test-only fixture for `/shared-hover-triggers.html`: many triggers that share
 * one hover card or tooltip. The grid has one Tab stop and its own arrow keys,
 * as an app would add them; in the strip every link is a stop. Each root logs
 * its `update:open` events, so a test can tell a move from a close and reopen.
 */
import { nextTick, ref, useTemplateRef } from 'vue'

import {
  GhostHoverCard,
  GhostHoverCardContent,
  GhostHoverCardTrigger,
  GhostTooltip,
  GhostTooltipContent,
  GhostTooltipTrigger,
} from '@ghostvue/vue'

const COLUMNS = 6
const cells = Array.from({ length: 60 }, (_, index) => index + 1)

const currentCell = ref(1)
const grid = useTemplateRef<HTMLElement>('grid')
const gridEvents = ref<string[]>([])
const stripEvents = ref<string[]>([])
const tooltipEvents = ref<string[]>([])

function log(events: string[], open: boolean): void {
  events.push(open ? 'open' : 'close')
}

const steps: Record<string, number> = {
  ArrowRight: 1,
  ArrowLeft: -1,
  ArrowDown: COLUMNS,
  ArrowUp: -COLUMNS,
}

async function moveCell(event: KeyboardEvent): Promise<void> {
  const step = steps[event.key]
  const next = currentCell.value + (step ?? 0)
  if (step === undefined || next < 1 || next > cells.length) return
  event.preventDefault()
  currentCell.value = next
  await nextTick()
  grid.value
    ?.querySelector<HTMLElement>(`[data-cell="${String(next)}"]`)
    ?.focus()
}
</script>

<template>
  <h1>Shared hover trigger fixture</h1>

  <section aria-label="Grid">
    <button type="button">Before grid</button>
    <GhostHoverCard
      v-slot="{ activeValue }"
      :open-delay="100"
      :close-delay="300"
      @update:open="log(gridEvents, $event)"
    >
      <div
        ref="grid"
        class="grid"
        role="group"
        aria-label="Cells"
        data-testid="grid"
        @keydown="moveCell"
      >
        <GhostHoverCardTrigger
          v-for="cell in cells"
          :key="cell"
          as="a"
          class="cell"
          :href="`#cell-${cell}`"
          :trigger-value="`cell-${cell}`"
          :tabindex="cell === currentCell ? 0 : -1"
          :data-cell="cell"
        >
          {{ cell }}
        </GhostHoverCardTrigger>
      </div>
      <GhostHoverCardContent
        v-slot="{ value }"
        class="surface"
        data-testid="grid-card"
        placement="bottom-start"
        :offset="0"
        :flip="false"
        :shift="false"
      >
        <p data-testid="grid-value">{{ value }}</p>
        <a href="#open">Open</a>
        <a href="#history">History</a>
      </GhostHoverCardContent>
      <output data-testid="grid-active">{{ activeValue ?? 'none' }}</output>
    </GhostHoverCard>
    <button type="button">After grid</button>
    <output data-testid="grid-events">{{ gridEvents.join(' ') }}</output>
  </section>

  <section aria-label="Strip">
    <button type="button">Before strip</button>
    <GhostHoverCard
      :open-delay="500"
      :close-delay="300"
      @update:open="log(stripEvents, $event)"
    >
      <GhostHoverCardTrigger
        v-for="cell in ['one', 'two', 'three', 'four']"
        :key="cell"
        as="a"
        class="cell"
        :href="`#${cell}`"
        :trigger-value="cell"
      >
        {{ cell }}
      </GhostHoverCardTrigger>
      <GhostHoverCardContent
        v-slot="{ value }"
        class="surface"
        data-testid="strip-card"
        :offset="4"
      >
        <p data-testid="strip-value">{{ value }}</p>
        <a href="#details">Details</a>
      </GhostHoverCardContent>
    </GhostHoverCard>
    <button type="button">After strip</button>
    <output data-testid="strip-events">{{ stripEvents.join(' ') }}</output>
  </section>

  <!-- The card is inline after the last link, not after the active one. -->
  <section aria-label="Inline strip">
    <button type="button">Before inline strip</button>
    <GhostHoverCard :open-delay="500" :close-delay="300">
      <GhostHoverCardTrigger
        v-for="cell in ['red', 'green', 'blue']"
        :key="cell"
        as="a"
        class="cell"
        :href="`#${cell}`"
        :trigger-value="cell"
      >
        {{ cell }}
      </GhostHoverCardTrigger>
      <GhostHoverCardContent
        v-slot="{ value }"
        class="surface"
        data-testid="inline-card"
        :offset="4"
        :portal="false"
      >
        <p data-testid="inline-value">{{ value }}</p>
        <a href="#mix">Mix</a>
        <a href="#match">Match</a>
      </GhostHoverCardContent>
    </GhostHoverCard>
    <button type="button">After inline strip</button>
  </section>

  <section aria-label="Chart">
    <button type="button">Before chart</button>
    <GhostTooltip
      :delay-duration="100"
      :close-delay="200"
      @update:open="log(tooltipEvents, $event)"
    >
      <GhostTooltipTrigger
        v-for="month in ['January', 'February', 'March']"
        :key="month"
        class="cell column"
        :trigger-value="month"
        :aria-label="month"
      />
      <GhostTooltipContent
        v-slot="{ value }"
        class="surface"
        data-testid="chart-tooltip"
        :offset="4"
      >
        Findings in {{ value }}
      </GhostTooltipContent>
    </GhostTooltip>
    <output data-testid="chart-events">{{ tooltipEvents.join(' ') }}</output>
  </section>
</template>

<style>
section {
  align-items: center;
  display: flex;
  gap: 0.75rem;
  margin-block: 5rem;
}

/* No gaps, so a still pointer is on some cell wherever the grid scrolls to. */
.grid {
  block-size: 150px;
  display: grid;
  grid-template-columns: repeat(6, 48px);
  overflow-y: auto;
  padding: 4px;
}

.cell {
  background: #ffffff;
  block-size: 36px;
  border: 1px solid #595959;
  box-sizing: border-box;
  color: #111111;
  min-inline-size: 48px;
  text-align: center;
}

.column {
  block-size: 80px;
}

.surface {
  background: #ffffff;
  border: 1px solid #595959;
  box-sizing: border-box;
  color: #111111;
  padding: 0.5rem;
  z-index: 10;
}

/* Motion that would show if a move closed the card or tooltip and opened it. */
.surface[data-state='open'] {
  animation: surface-enter 150ms;
}

@keyframes surface-enter {
  from {
    opacity: 0;
  }
}
</style>
