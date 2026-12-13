<script setup lang="ts">
/*
 * Browser fixture for the opt-in layout utilities
 * (tests/e2e/layout-recipe.spec.ts): each utility with each gap, and the
 * nested cases measured in docs/plans/layout-primitives.md section 4. Page
 * CSS sets no display, gap or grid property, so every gap, track and flow
 * comes from the stylesheet.
 */
const inlineItems = [
  'Design',
  'Build',
  'Review',
  'Ship',
  'Measure',
  'Iterate',
  'Document',
  'Support',
]
</script>

<template>
  <div class="layout-recipe-page">
    <h1>Layout utilities</h1>

    <h2>Stack</h2>
    <div data-layout="inline" data-testid="stack-row">
      <div data-layout="stack" data-layout-gap="sm" data-testid="stack-sm">
        <div class="cell">sm</div>
        <div class="cell">sm</div>
        <div class="cell">sm</div>
      </div>
      <div data-layout="stack" data-testid="stack-md">
        <div class="cell">md (default)</div>
        <div class="cell">md (default)</div>
        <div class="cell">md (default)</div>
      </div>
      <div data-layout="stack" data-layout-gap="lg" data-testid="stack-lg">
        <div class="cell">lg</div>
        <div class="cell">lg</div>
        <div class="cell">lg</div>
      </div>
    </div>

    <h2>Inline</h2>
    <div data-layout="inline" data-testid="inline">
      <span v-for="item in inlineItems" :key="item" class="cell">{{
        item
      }}</span>
    </div>

    <h2>Grid</h2>
    <ul data-layout="grid" class="cells" data-testid="grid">
      <li v-for="n in 5" :key="n" class="cell">16rem track {{ n }}</li>
    </ul>
    <ul
      data-layout="grid"
      data-layout-gap="sm"
      class="cells"
      style="--ghost-layout-min: 8rem"
      data-testid="grid-min"
    >
      <li v-for="n in 7" :key="n" class="cell">8rem {{ n }}</li>
    </ul>

    <h2>Nested</h2>
    <!-- An inline row in an lg stack keeps its own md default gap. -->
    <h3>Inline in an lg stack</h3>
    <div data-layout="stack" data-layout-gap="lg" data-testid="nested-stack">
      <div class="cell">lg stack</div>
      <div data-layout="inline" data-testid="nested-inline">
        <span class="cell">inline</span>
        <span class="cell">keeps</span>
        <span class="cell">md</span>
      </div>
    </div>
    <!-- data-layout-gap="lg" under nested compact density uses compact lg. -->
    <h3>lg stack under nested compact density</h3>
    <div data-ghost-density="compact">
      <div
        data-layout="stack"
        data-layout-gap="lg"
        data-testid="nested-compact"
      >
        <div class="cell">compact lg</div>
        <div class="cell">compact lg</div>
      </div>
    </div>
    <!--
      A layout that sets --ghost-layout-min does not pass it to a nested grid:
      the first nested grid keeps 16rem, the second sets 8rem on itself.
    -->
    <h3>Grids in a stack that sets 8rem</h3>
    <div
      data-layout="stack"
      style="--ghost-layout-min: 8rem"
      data-testid="nested-grid-parent"
    >
      <ul data-layout="grid" class="cells" data-testid="nested-grid-default">
        <li v-for="n in 4" :key="n" class="cell">16rem {{ n }}</li>
      </ul>
      <ul
        data-layout="grid"
        class="cells"
        style="--ghost-layout-min: 8rem"
        data-testid="nested-grid-own"
      >
        <li v-for="n in 6" :key="n" class="cell">8rem {{ n }}</li>
      </ul>
    </div>

    <!-- A data-layout value the utilities do not define stays untouched. -->
    <h2>Other data-layout value</h2>
    <div data-layout="narrow" data-testid="other-value">
      <div class="cell">narrow</div>
      <div class="cell">narrow</div>
    </div>
  </div>
</template>

<style scoped>
/* Page chrome only: no display, gap or grid property, so every layout on
   the page comes from the utilities. */
.layout-recipe-page {
  max-inline-size: 60rem;
  padding: 1rem;
  color: var(--ghost-surface-fg);
}

h1,
h2,
h3 {
  font-size: 1rem;
  margin: 1rem 0 0.5rem;
}

h3 {
  font-size: 0.875rem;
  font-weight: normal;
}

.cells {
  list-style: none;
  margin: 0;
  padding: 0;
}

.cell {
  padding: 0.25rem 0.5rem;
  border: 1px solid var(--ghost-border-default);
  border-radius: 0.25rem;
  background: var(--ghost-surface-muted-bg);
}
</style>
