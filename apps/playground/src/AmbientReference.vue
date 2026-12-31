<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostButton as GhostButtonThemed,
  GhostInteractiveSurface,
} from '@ghostvue/themes'

import SurfaceExperiment from './SurfaceExperiment.vue'

const selected = ref('')
const showcases = ['holographic', 'x-ray', 'deep-space'] as const
const intensity = ref(1)
const flagships = ['calm', 'vibrant', 'mono'] as const
</script>

<template>
  <section
    class="ambient-reference"
    aria-labelledby="ambient-reference-heading"
    data-testid="ambient-reference"
  >
    <h2 id="ambient-reference-heading">Ambient interactivity</h2>
    <p>
      Combine accents and one showcase. Effects are decoration and turn off
      under
      <code>prefers-reduced-motion</code> and coarse pointers. Only artwork with
      <code>rest="visible"</code> stays, without moving.
    </p>

    <div
      class="ghost-theme stage"
      data-ghost-mode="light"
      data-testid="ambient-stage"
      :style="{ '--ghost-motion-intensity': String(intensity) }"
    >
      <div class="toolbar">
        <span>
          Intensity
          <button
            type="button"
            data-testid="ambient-intensity-full"
            @click="intensity = 1"
          >
            1
          </button>
          <button
            type="button"
            data-testid="ambient-intensity-half"
            @click="intensity = 0.5"
          >
            0.5
          </button>
          <button
            type="button"
            data-testid="ambient-intensity-off"
            @click="intensity = 0"
          >
            0
          </button>
          <span data-testid="ambient-intensity-value">{{ intensity }}</span>
        </span>
      </div>

      <div class="demo-grid">
        <GhostInteractiveSurface
          as="article"
          class="host"
          data-elevation="2"
          data-testid="ambient-spotlight"
        >
          <h3>Spotlight</h3>
          <p>
            The glow follows the pointer through
            <code>--ghost-pointer-x</code> and <code>--ghost-pointer-y</code>.
            Copy stays readable without the effect.
          </p>
        </GhostInteractiveSurface>

        <article
          class="host rest"
          data-elevation="2"
          data-testid="ambient-button-host"
        >
          <h3>GhostButton opt-in</h3>
          <p>
            Off by default. This control sets
            <code>interactive="spotlight"</code>.
          </p>
          <div data-testid="ambient-button-shot">
            <GhostButtonThemed
              interactive="spotlight"
              data-testid="ambient-button-spotlight"
            >
              Save report
            </GhostButtonThemed>
          </div>
        </article>
      </div>
      <h3>Showcases with all four accents</h3>
      <div class="demo-grid">
        <GhostInteractiveSurface
          v-for="look in showcases"
          :key="look"
          :effects="[look, 'spotlight', 'edge-light', 'magnetic', 'tilt']"
          :data-testid="look"
          class="host specimen"
          data-elevation="2"
        >
          <strong>{{ look }}</strong>
          <button type="button" @click="selected = look">
            Select {{ look }}
          </button>
        </GhostInteractiveSurface>
        <!-- In the same grid, so the page below moves by whole pixels and its
             pictures stay the same. -->
        <GhostInteractiveSurface
          v-for="look in showcases"
          :key="look"
          :effects="[look, 'spotlight', 'edge-light', 'magnetic', 'tilt']"
          :data-testid="`rest-${look}`"
          class="host specimen"
          data-elevation="2"
          rest="visible"
        >
          <template #background><div class="scene-sky" /></template>
          <template #foreground><div class="scene-hill" /></template>
          <template #reveal><div class="scene-sky" /></template>
          <strong>{{ look }} at rest</strong>
          <button type="button" @click="selected = 'resting ' + look">
            Select resting {{ look }}
          </button>
        </GhostInteractiveSurface>
      </div>
      <p role="status">
        {{ selected ? 'Selected ' + selected : 'Choose a surface' }}
      </p>
      <h3>A surface inside another surface</h3>
      <GhostInteractiveSurface
        as="section"
        class="host nested-outer"
        data-elevation="1"
        data-testid="ambient-nested-outer"
      >
        <p>Each surface tracks the pointer on its own.</p>
        <GhostInteractiveSurface
          :effects="['x-ray', 'spotlight']"
          class="host specimen nested-inner"
          data-elevation="2"
          data-testid="ambient-nested-inner"
        >
          <strong>Inner</strong>
          <button type="button" @click="selected = 'nested'">
            Select nested
          </button>
        </GhostInteractiveSurface>
      </GhostInteractiveSurface>
      <h3>Playground experiments</h3>
      <div class="demo-grid">
        <SurfaceExperiment effect="gravity" :intensity="intensity" />
        <SurfaceExperiment effect="decay" :intensity="intensity" />
      </div>
    </div>

    <h3>Flagship tuning</h3>
    <p>
      Calm and mono use the subtle knob (mono’s chroma-0 primary is the
      hairline). Vibrant uses expressive.
    </p>
    <div class="flagship-grid">
      <div
        v-for="theme in flagships"
        :key="theme"
        class="ghost-theme flagship"
        :data-ghost-theme="theme"
        data-ghost-mode="light"
        :data-testid="`ambient-flagship-${theme}`"
      >
        <strong>{{ theme }}</strong>
        <GhostInteractiveSurface
          class="host compact"
          data-elevation="2"
          :data-testid="`ambient-flagship-surface-${theme}`"
        >
          Preview
        </GhostInteractiveSurface>
      </div>
    </div>
  </section>
</template>

<style scoped>
.ambient-reference {
  font-family: Arial, Helvetica, sans-serif;
}

.stage {
  border-radius: var(--ghost-radius-lg);
  margin-block: var(--ghost-space-stack-md);
  padding: var(--ghost-space-inset-md);
}

.toolbar {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-md);
  margin-block-end: var(--ghost-space-stack-md);
}

.toolbar button {
  font: inherit;
}

.demo-grid,
.flagship-grid {
  display: grid;
  gap: var(--ghost-space-gap-lg);
  grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
}

:deep(.specimen) {
  display: grid;
  align-content: space-between;
  justify-items: start;
  border-radius: 1rem;
}
:deep(.host) {
  min-block-size: 12rem;
  padding: var(--ghost-space-inset-md);
}

:deep(.host) h3,
:deep(.host) p {
  margin: 0;
}

:deep(.host) p {
  color: var(--ghost-text-muted);
}

.host.rest {
  display: grid;
  gap: var(--ghost-space-stack-sm);
  justify-items: start;
  min-block-size: 12rem;
  padding: var(--ghost-space-inset-md);
}

.scene-sky,
.scene-hill {
  position: absolute;
  inset: 0;
}

.scene-sky {
  background: #bfe3ff;
}

.scene-hill {
  background: #9fd8a8;
  clip-path: ellipse(60% 45% at 70% 100%);
}

:deep(.nested-outer) {
  display: grid;
  gap: var(--ghost-space-stack-sm);
}

:deep(.nested-inner) {
  justify-self: start;
  inline-size: min(16rem, 100%);
}

:deep(.compact) {
  min-block-size: 5.5rem;
}

.flagship {
  border-radius: var(--ghost-radius-md);
  display: grid;
  gap: var(--ghost-space-stack-sm);
  padding: var(--ghost-space-inset-sm);
}
</style>
