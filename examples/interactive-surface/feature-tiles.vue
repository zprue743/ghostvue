<script setup lang="ts">
import {
  GhostBadge,
  GhostInteractiveSurface,
  GhostLink,
} from '@ghostvue/themes'

const capabilities = [
  {
    title: 'Pointer tracking',
    tag: 'Ambient',
    description:
      'Updates --ghost-pointer-x and --ghost-pointer-y smoothly on pointer move.',
    action: 'Read the styling hooks',
    href: '/components/interactive-surface#styling',
  },
  {
    title: 'Reduced motion',
    tag: 'Accessible',
    description:
      'Disables spotlight tracking automatically when prefers-reduced-motion is active.',
    action: 'Review accessibility behavior',
    href: '/components/interactive-surface#accessibility-and-environment-behavior',
  },
] as const
</script>

<template>
  <div class="surface-showcase-frame">
    <div class="surface-showcase">
      <GhostInteractiveSurface
        v-for="item in capabilities"
        :key="item.title"
        class="surface-showcase__tile"
      >
        <div class="surface-showcase__header">
          <span class="surface-showcase__title">{{ item.title }}</span>
          <GhostBadge tone="neutral" variant="soft" size="sm">
            {{ item.tag }}
          </GhostBadge>
        </div>
        <span class="surface-showcase__copy">{{ item.description }}</span>
        <!--
          The surface is decoration and never takes focus. The tile's action is
          a real link inside it, so keyboard users reach it and see its focus ring.
        -->
        <span class="surface-showcase__action">
          <GhostLink :href="item.href">{{ item.action }}</GhostLink>
        </span>
      </GhostInteractiveSurface>
    </div>
  </div>
</template>

<style scoped>
/* The layout below follows the width of this box, not of the window. */
.surface-showcase-frame {
  container: surface-showcase-frame / inline-size;
}

.surface-showcase {
  display: grid;
  gap: var(--ghost-space-stack-md);
}

.surface-showcase__header {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
  justify-content: space-between;
}

.surface-showcase__title {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-md);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-snug);
}

.surface-showcase__action {
  align-self: end;
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-normal);
}

.surface-showcase__copy {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-normal);
}

@container surface-showcase-frame (min-width: 30rem) {
  .surface-showcase {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>

<!--
  Unscoped on purpose: the themed surface forwards `class` to its inner
  element, which does not carry this file's scoped attribute.
-->
<style>
.surface-showcase__tile {
  background-color: var(--ghost-elevation-1-bg, Canvas);
  border: var(--ghost-border-hairline-width, 1px) solid
    var(--ghost-elevation-1-border, CanvasText);
  border-radius: var(--ghost-radius-md, 0.5rem);
  box-sizing: border-box;
  display: grid;
  gap: var(--ghost-space-gap-xs);
  /* Header and copy stay together; the action sits at the bottom edge. */
  grid-template-rows: auto auto 1fr;
  min-block-size: 7rem;
  padding: var(--ghost-space-inset-md);
}
</style>
