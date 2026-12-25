<script setup lang="ts">
/*
 * Browser fixture for `data-layout-fit` (tests/e2e/layout-recipe.spec.ts):
 * four KPI tiles in a row wide enough for more tracks than tiles, with and
 * without the modifier, and with more tiles than one row holds. It has its own
 * view (`?view=fit`) so the main layout fixture's screenshots do not move.
 * Page CSS sets no display, gap or grid property.
 */
const tiles = ['Open', 'Overdue', 'Due today', 'Closed']
</script>

<template>
  <div class="layout-fit-page">
    <h2>Default</h2>
    <ul data-layout="grid" style="--ghost-layout-min: 8rem" data-testid="fill">
      <li v-for="tile in tiles" :key="tile" class="tile">{{ tile }}</li>
    </ul>

    <h2>data-layout-fit</h2>
    <ul
      data-layout="grid"
      data-layout-fit
      style="--ghost-layout-min: 8rem"
      data-testid="fit"
    >
      <li v-for="tile in tiles" :key="tile" class="tile">{{ tile }}</li>
    </ul>

    <h2>Bound to false</h2>
    <ul
      data-layout="grid"
      :data-layout-fit="false"
      style="--ghost-layout-min: 8rem"
      data-testid="fit-off"
    >
      <li v-for="tile in tiles" :key="tile" class="tile">{{ tile }}</li>
    </ul>

    <h2>More tiles than one row holds</h2>
    <ul
      data-layout="grid"
      data-layout-fit
      style="--ghost-layout-min: 8rem"
      data-testid="fit-wrapped"
    >
      <li v-for="n in 9" :key="n" class="tile">Tile {{ n }}</li>
    </ul>

    <!-- The modifier does nothing on the other layouts. -->
    <h2>On a stack</h2>
    <div data-layout="stack" data-layout-fit data-testid="fit-stack">
      <div class="tile">Stack</div>
      <div class="tile">Stack</div>
    </div>
  </div>
</template>

<style scoped>
.layout-fit-page {
  max-inline-size: 60rem;
  padding: 1rem;
  color: var(--ghost-surface-fg);
}

h2 {
  font-size: 1rem;
  margin: 1rem 0 0.5rem;
}

ul {
  list-style: none;
  margin: 0;
  padding: 0;
}

.tile {
  padding: 0.25rem 0.5rem;
  border: 1px solid var(--ghost-border-default);
  border-radius: 0.25rem;
  background: var(--ghost-surface-muted-bg);
}
</style>
