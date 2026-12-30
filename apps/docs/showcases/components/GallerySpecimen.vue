<script setup lang="ts">
/** One component of the gallery: its name, and examples of it. */
defineProps<{
  title: string
  /** For components that need the whole row, such as a data table. */
  wide?: boolean
}>()
</script>

<template>
  <!-- Theme Studio finds a card by `data-specimen` to point it out. -->
  <section
    class="specimen"
    :class="{ 'specimen--wide': wide }"
    :data-specimen="title"
  >
    <h3 class="specimen__title">{{ title }}</h3>
    <div class="specimen__content">
      <slot />
    </div>
  </section>
</template>

<style scoped>
.specimen {
  align-content: start;
  background: var(--ghost-elevation-1-bg);
  border: var(--ghost-border-hairline-width) solid
    var(--ghost-elevation-1-border);
  border-radius: var(--ghost-radius-lg);
  display: grid;
  gap: var(--ghost-space-stack-md);
  grid-template-columns: minmax(0, 1fr);
  min-inline-size: 0;
  padding: var(--ghost-space-inset-md);
}

.specimen--wide {
  grid-column: 1 / -1;
}

.specimen__title {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  font-weight: var(--ghost-type-weight-medium);
}

.specimen__content {
  display: grid;
  gap: var(--ghost-space-stack-lg);
  grid-template-columns: minmax(0, 1fr);
}
</style>
