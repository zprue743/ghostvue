<script setup lang="ts">
import { ref, useId } from 'vue'

import { GhostPortal } from '@ghostvue/vue'

const reports = ['Quarterly revenue', 'Churn by plan', 'Support backlog']

// The tray is rendered after the list in this template, so the portal sets
// `defer`: without it the selector is looked up before the tray exists.
const trayId = `activity-tray-${useId()}`
const copied = ref<string | null>(null)
const inline = ref(false)
</script>

<template>
  <div class="portal-tray">
    <label class="portal-tray__option">
      <input v-model="inline" type="checkbox" />
      Keep notices inline (<code>disabled</code>)
    </label>

    <div class="portal-tray__layout">
      <ul class="portal-tray__reports" aria-label="Reports">
        <li v-for="report in reports" :key="report" class="portal-tray__report">
          <span class="portal-tray__name">{{ report }}</span>
          <button
            type="button"
            class="portal-tray__button"
            @click="copied = report"
          >
            Copy link
          </button>
          <GhostPortal
            v-if="copied === report"
            :to="`#${trayId}`"
            :disabled="inline"
            defer
          >
            <p class="portal-tray__notice">Copied the link to {{ report }}.</p>
          </GhostPortal>
        </li>
      </ul>

      <div
        :id="trayId"
        class="portal-tray__tray"
        role="region"
        aria-label="Activity"
      >
        <p class="portal-tray__heading">Activity</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.portal-tray {
  container: portal-tray / inline-size;
  display: grid;
  gap: 0.75rem;
}

.portal-tray__option {
  align-items: center;
  display: flex;
  font-size: 0.875rem;
  gap: 0.5rem;
}

.portal-tray__layout {
  display: grid;
  gap: 0.75rem;
}

@container portal-tray (min-width: 560px) {
  .portal-tray__layout {
    grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
  }
}

.portal-tray__reports {
  border: 1px solid var(--ghost-border-default, GrayText);
  border-radius: 0.5rem;
  display: grid;
  list-style: none;
  margin: 0;
  padding: 0;
}

.portal-tray__report {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  justify-content: space-between;
  margin: 0;
  padding: 0.5rem 0.75rem;
}

.portal-tray__report + .portal-tray__report {
  border-block-start: 1px solid var(--ghost-border-default, GrayText);
}

.portal-tray__name {
  font-size: 0.875rem;
  font-weight: 600;
}

.portal-tray__button {
  background: var(--ghost-surface-bg, Canvas);
  border: 1px solid var(--ghost-border-default, GrayText);
  border-radius: 0.375rem;
  color: var(--ghost-surface-fg, CanvasText);
  cursor: pointer;
  font: inherit;
  font-size: 0.875rem;
  padding: 0.25rem 0.75rem;
}

.portal-tray__button:focus-visible {
  outline: 2px solid var(--ghost-focus-ring-color, Highlight);
  outline-offset: 2px;
}

.portal-tray__tray {
  align-content: start;
  border: 1px dashed var(--ghost-border-default, GrayText);
  border-radius: 0.5rem;
  display: grid;
  gap: 0.5rem;
  min-block-size: 5rem;
  padding: 0.75rem;
}

.portal-tray__heading,
.portal-tray__notice {
  font-size: 0.875rem;
  line-height: 1.4;
  margin: 0;
}

.portal-tray__heading {
  font-weight: 600;
}

.portal-tray__notice {
  flex-basis: 100%;
}
</style>
