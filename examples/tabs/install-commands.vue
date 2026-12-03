<script setup lang="ts">
import {
  GhostCard,
  GhostTabs,
  GhostTabsContent,
  GhostTabsList,
  GhostTabsTrigger,
} from '@ghostvue/themes'

const managers = [
  { value: 'pnpm', label: 'pnpm', command: 'pnpm add @ghostvue/themes' },
  { value: 'npm', label: 'npm', command: 'npm install @ghostvue/themes' },
  { value: 'yarn', label: 'Yarn', command: 'yarn add @ghostvue/themes' },
] as const
</script>

<template>
  <div class="install-commands">
    <GhostCard>
      <template #header>
        <div class="install-commands__titles">
          <span id="install-commands-title" class="install-commands__title">
            Install the theme package
          </span>
          <span class="install-commands__meta">
            Pick your package manager and run the command in your app.
          </span>
        </div>
      </template>

      <!--
        The card already draws the border and padding, so each panel uses
        variant="plain" instead of drawing a second frame inside it. The
        panels stay tab stops with the same focus ring.
      -->
      <GhostTabs default-value="pnpm">
        <div class="install-commands__tabs">
          <GhostTabsList aria-labelledby="install-commands-title">
            <GhostTabsTrigger
              v-for="manager in managers"
              :key="manager.value"
              :value="manager.value"
            >
              {{ manager.label }}
            </GhostTabsTrigger>
          </GhostTabsList>
          <GhostTabsContent
            v-for="manager in managers"
            :key="manager.value"
            :value="manager.value"
            variant="plain"
          >
            <code class="install-commands__command">{{ manager.command }}</code>
          </GhostTabsContent>
        </div>
      </GhostTabs>
    </GhostCard>
  </div>
</template>

<style scoped>
.install-commands {
  display: grid;
  max-inline-size: 32rem;
}

.install-commands__titles {
  display: grid;
  gap: var(--ghost-space-gap-xs);
}

.install-commands__title {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-md);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-snug);
}

.install-commands__meta {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-normal);
}

.install-commands__tabs {
  display: grid;
}

.install-commands__command {
  color: var(--ghost-text-default);
  font-family: var(--ghost-type-family-mono);
  font-size: var(--ghost-type-size-sm);
  overflow-wrap: anywhere;
}
</style>
